import { db, auth } from './firebase';
import { ref, get, set } from 'firebase/database';
import {
  CryptoAssetWallet,
  CryptoNetworkAddress,
  SUPPORTED_CRYPTO_SPECS,
  formatSingleNetworkAddress,
  generateAllUserCryptoWallets,
  truncateAddress
} from './cryptoAddressGenerator';

export type { CryptoAssetWallet, CryptoNetworkAddress };
export { SUPPORTED_CRYPTO_SPECS, generateAllUserCryptoWallets, truncateAddress };

const STORAGE_KEY_PREFIX = 'garuda_crypto_wallets_';

export function getUserCryptoWallets(uid: string, email?: string | null): CryptoAssetWallet[] {
  const safeUid = uid || 'demo_user';
  const storageKey = `${STORAGE_KEY_PREFIX}${safeUid}`;

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= SUPPORTED_CRYPTO_SPECS.length) {
        return parsed;
      }
    }
  } catch {}

  const fresh = generateAllUserCryptoWallets(safeUid, email);
  saveUserCryptoWallets(safeUid, fresh);
  return fresh;
}

export function saveUserCryptoWallets(uid: string, wallets: CryptoAssetWallet[]): void {
  const safeUid = uid || 'demo_user';
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${safeUid}`, JSON.stringify(wallets));
  } catch {}

  // Sync quietly to Firebase RTDB if user is authenticated
  if (auth.currentUser && auth.currentUser.uid === safeUid) {
    try {
      const addrRef = ref(db, `users/${safeUid}/cryptoAddresses`);
      set(addrRef, wallets).catch(() => {});
    } catch {}
  }
}

export async function syncCryptoWalletsWithCloudAndServer(
  uid: string,
  email?: string | null
): Promise<CryptoAssetWallet[]> {
  const safeUid = uid || 'demo_user';
  const targetEmail = (email || `${safeUid}@garudainvest.id`).trim().toLowerCase();

  // 1. Try reading from backend first so server & client match
  try {
    const res = await fetch('/api/user/crypto-addresses', {
      headers: { 'X-User-Email': targetEmail }
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.addresses) && data.addresses.length > 0) {
        saveUserCryptoWallets(safeUid, data.addresses);
        return data.addresses;
      }
    }
  } catch {}

  // 2. Fallback to Firebase RTDB if available
  if (auth.currentUser && auth.currentUser.uid === safeUid) {
    try {
      const addrRef = ref(db, `users/${safeUid}/cryptoAddresses`);
      const snap = await get(addrRef);
      if (snap.exists() && Array.isArray(snap.val())) {
        const list = snap.val() as CryptoAssetWallet[];
        saveUserCryptoWallets(safeUid, list);
        return list;
      }
    } catch {}
  }

  return getUserCryptoWallets(safeUid, email);
}

export async function rotateUserCryptoAddress(
  uid: string,
  email: string | null | undefined,
  symbol: string,
  networkId: string
): Promise<CryptoAssetWallet[]> {
  const current = getUserCryptoWallets(uid, email);
  const spec = SUPPORTED_CRYPTO_SPECS.find((s) => s.symbol === symbol);
  const netSpec = spec?.networks.find((n) => n.networkId === networkId);
  if (!spec || !netSpec) return current;

  const targetEmail = (email || `${uid || 'demo_user'}@garudainvest.id`).trim().toLowerCase();
  const userSeed = targetEmail || uid || 'demo_user';

  let updatedServerList: CryptoAssetWallet[] | null = null;
  try {
    const res = await fetch('/api/user/crypto-addresses/rotate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Email': targetEmail
      },
      body: JSON.stringify({ symbol, networkId })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.addresses)) {
        updatedServerList = data.addresses;
      }
    }
  } catch {}

  if (updatedServerList) {
    saveUserCryptoWallets(uid, updatedServerList);
    return updatedServerList;
  }

  const next = current.map((wallet) => {
    if (wallet.symbol !== symbol) return wallet;
    const updatedNets = wallet.networks.map((net) => {
      if (net.networkId !== networkId) return net;
      const nextNonce = (net.nonce || 0) + 1;
      const generated = formatSingleNetworkAddress(userSeed, netSpec.format, netSpec.networkId, nextNonce);
      return {
        ...net,
        address: generated.address,
        ...(netSpec.needsMemo ? { memo: generated.memo } : {}),
        nonce: nextNonce
      };
    });
    return {
      ...wallet,
      networks: updatedNets,
      updatedAt: Date.now()
    };
  });

  saveUserCryptoWallets(uid, next);
  return next;
}
