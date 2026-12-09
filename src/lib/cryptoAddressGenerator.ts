export interface CryptoNetworkAddress {
  networkId: string;
  networkName: string;
  protocol: string;
  address: string;
  memo?: string;
  memoLabel?: string;
  minDeposit: string;
  confirmations: number;
  estimatedTime: string;
  nonce?: number;
}

export interface CryptoAssetWallet {
  symbol: string;
  name: string;
  category: 'Layer 1' | 'ERC-20 / EVM' | 'Meme & Alt';
  networks: CryptoNetworkAddress[];
  defaultNetworkId: string;
  updatedAt: number;
}

export interface CryptoAssetSpec {
  symbol: string;
  name: string;
  category: 'Layer 1' | 'ERC-20 / EVM' | 'Meme & Alt';
  networks: {
    networkId: string;
    networkName: string;
    protocol: string;
    format:
      | 'btc_bech32'
      | 'evm_hex'
      | 'sol_base58'
      | 'trc20_base58'
      | 'xrp_base58'
      | 'ada_bech32'
      | 'doge_base58'
      | 'dot_ss58'
      | 'near_hex'
      | 'sui_hex'
      | 'ton_base64'
      | 'ltc_bech32';
    needsMemo?: boolean;
    memoLabel?: string;
    minDeposit: string;
    confirmations: number;
    estimatedTime: string;
  }[];
}

export const SUPPORTED_CRYPTO_SPECS: CryptoAssetSpec[] = [
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'btc-segwit',
        networkName: 'Bitcoin (SegWit)',
        protocol: 'Bitcoin Native SegWit',
        format: 'btc_bech32',
        minDeposit: '0.0001 BTC',
        confirmations: 2,
        estimatedTime: '~20 menit'
      },
      {
        networkId: 'btc-bep20',
        networkName: 'BNB Smart Chain (BEP-20)',
        protocol: 'BEP-20',
        format: 'evm_hex',
        minDeposit: '0.00005 BTC',
        confirmations: 15,
        estimatedTime: '~2 menit'
      }
    ]
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'eth-erc20',
        networkName: 'Ethereum (ERC-20)',
        protocol: 'ERC-20',
        format: 'evm_hex',
        minDeposit: '0.001 ETH',
        confirmations: 12,
        estimatedTime: '~3 menit'
      },
      {
        networkId: 'eth-arbitrum',
        networkName: 'Arbitrum One',
        protocol: 'Arbitrum',
        format: 'evm_hex',
        minDeposit: '0.0005 ETH',
        confirmations: 12,
        estimatedTime: '~1 menit'
      },
      {
        networkId: 'eth-bep20',
        networkName: 'BNB Smart Chain (BEP-20)',
        protocol: 'BEP-20',
        format: 'evm_hex',
        minDeposit: '0.001 ETH',
        confirmations: 15,
        estimatedTime: '~2 menit'
      }
    ]
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    category: 'ERC-20 / EVM',
    networks: [
      {
        networkId: 'usdt-trc20',
        networkName: 'Tron (TRC-20)',
        protocol: 'TRC-20',
        format: 'trc20_base58',
        minDeposit: '1 USDT',
        confirmations: 1,
        estimatedTime: '~1 menit'
      },
      {
        networkId: 'usdt-erc20',
        networkName: 'Ethereum (ERC-20)',
        protocol: 'ERC-20',
        format: 'evm_hex',
        minDeposit: '5 USDT',
        confirmations: 12,
        estimatedTime: '~3 menit'
      },
      {
        networkId: 'usdt-bep20',
        networkName: 'BNB Smart Chain (BEP-20)',
        protocol: 'BEP-20',
        format: 'evm_hex',
        minDeposit: '1 USDT',
        confirmations: 15,
        estimatedTime: '~2 menit'
      },
      {
        networkId: 'usdt-sol',
        networkName: 'Solana (SPL)',
        protocol: 'SPL',
        format: 'sol_base58',
        minDeposit: '1 USDT',
        confirmations: 1,
        estimatedTime: '~30 detik'
      }
    ]
  },
  {
    symbol: 'BNB',
    name: 'BNB',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'bnb-bep20',
        networkName: 'BNB Smart Chain (BEP-20)',
        protocol: 'BEP-20',
        format: 'evm_hex',
        minDeposit: '0.005 BNB',
        confirmations: 15,
        estimatedTime: '~2 menit'
      }
    ]
  },
  {
    symbol: 'SOL',
    name: 'Solana',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'sol-spl',
        networkName: 'Solana Network',
        protocol: 'Solana SPL',
        format: 'sol_base58',
        minDeposit: '0.01 SOL',
        confirmations: 1,
        estimatedTime: '~30 detik'
      }
    ]
  },
  {
    symbol: 'XRP',
    name: 'XRP',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'xrp-ledger',
        networkName: 'XRP Ledger',
        protocol: 'Ripple',
        format: 'xrp_base58',
        needsMemo: true,
        memoLabel: 'Destination Tag',
        minDeposit: '1 XRP',
        confirmations: 1,
        estimatedTime: '~10 detik'
      }
    ]
  },
  {
    symbol: 'ADA',
    name: 'Cardano',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'ada-cardano',
        networkName: 'Cardano Network',
        protocol: 'Cardano',
        format: 'ada_bech32',
        minDeposit: '2 ADA',
        confirmations: 15,
        estimatedTime: '~5 menit'
      }
    ]
  },
  {
    symbol: 'DOGE',
    name: 'Dogecoin',
    category: 'Meme & Alt',
    networks: [
      {
        networkId: 'doge-mainnet',
        networkName: 'Dogecoin Network',
        protocol: 'Dogecoin',
        format: 'doge_base58',
        minDeposit: '5 DOGE',
        confirmations: 6,
        estimatedTime: '~6 menit'
      }
    ]
  },
  {
    symbol: 'AVAX',
    name: 'Avalanche',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'avax-cchain',
        networkName: 'Avalanche C-Chain',
        protocol: 'AVAX-C',
        format: 'evm_hex',
        minDeposit: '0.05 AVAX',
        confirmations: 12,
        estimatedTime: '~1 menit'
      }
    ]
  },
  {
    symbol: 'MATIC',
    name: 'Polygon (POL)',
    category: 'ERC-20 / EVM',
    networks: [
      {
        networkId: 'matic-polygon',
        networkName: 'Polygon POS',
        protocol: 'Polygon',
        format: 'evm_hex',
        minDeposit: '1 POL',
        confirmations: 32,
        estimatedTime: '~2 menit'
      },
      {
        networkId: 'matic-erc20',
        networkName: 'Ethereum (ERC-20)',
        protocol: 'ERC-20',
        format: 'evm_hex',
        minDeposit: '10 POL',
        confirmations: 12,
        estimatedTime: '~3 menit'
      }
    ]
  },
  {
    symbol: 'LINK',
    name: 'Chainlink',
    category: 'ERC-20 / EVM',
    networks: [
      {
        networkId: 'link-erc20',
        networkName: 'Ethereum (ERC-20)',
        protocol: 'ERC-20',
        format: 'evm_hex',
        minDeposit: '0.2 LINK',
        confirmations: 12,
        estimatedTime: '~3 menit'
      }
    ]
  },
  {
    symbol: 'DOT',
    name: 'Polkadot',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'dot-relay',
        networkName: 'Polkadot Relay Chain',
        protocol: 'Polkadot',
        format: 'dot_ss58',
        minDeposit: '0.5 DOT',
        confirmations: 12,
        estimatedTime: '~2 menit'
      }
    ]
  },
  {
    symbol: 'NEAR',
    name: 'NEAR Protocol',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'near-mainnet',
        networkName: 'NEAR Protocol',
        protocol: 'NEAR',
        format: 'near_hex',
        minDeposit: '0.2 NEAR',
        confirmations: 1,
        estimatedTime: '~10 detik'
      }
    ]
  },
  {
    symbol: 'SUI',
    name: 'Sui Network',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'sui-mainnet',
        networkName: 'Sui Network',
        protocol: 'SUI',
        format: 'sui_hex',
        minDeposit: '0.5 SUI',
        confirmations: 1,
        estimatedTime: '~10 detik'
      }
    ]
  },
  {
    symbol: 'PEPE',
    name: 'Pepe Coin',
    category: 'Meme & Alt',
    networks: [
      {
        networkId: 'pepe-erc20',
        networkName: 'Ethereum (ERC-20)',
        protocol: 'ERC-20',
        format: 'evm_hex',
        minDeposit: '100,000 PEPE',
        confirmations: 12,
        estimatedTime: '~3 menit'
      }
    ]
  },
  {
    symbol: 'SHIB',
    name: 'Shiba Inu',
    category: 'Meme & Alt',
    networks: [
      {
        networkId: 'shib-erc20',
        networkName: 'Ethereum (ERC-20)',
        protocol: 'ERC-20',
        format: 'evm_hex',
        minDeposit: '50,000 SHIB',
        confirmations: 12,
        estimatedTime: '~3 menit'
      },
      {
        networkId: 'shib-bep20',
        networkName: 'BNB Smart Chain (BEP-20)',
        protocol: 'BEP-20',
        format: 'evm_hex',
        minDeposit: '20,000 SHIB',
        confirmations: 15,
        estimatedTime: '~2 menit'
      }
    ]
  },
  {
    symbol: 'TON',
    name: 'Toncoin',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'ton-mainnet',
        networkName: 'The Open Network (TON)',
        protocol: 'TON',
        format: 'ton_base64',
        needsMemo: true,
        memoLabel: 'Memo / Comment',
        minDeposit: '0.2 TON',
        confirmations: 1,
        estimatedTime: '~15 detik'
      }
    ]
  },
  {
    symbol: 'LTC',
    name: 'Litecoin',
    category: 'Layer 1',
    networks: [
      {
        networkId: 'ltc-segwit',
        networkName: 'Litecoin Network',
        protocol: 'LTC SegWit',
        format: 'ltc_bech32',
        minDeposit: '0.01 LTC',
        confirmations: 6,
        estimatedTime: '~15 menit'
      }
    ]
  },
  {
    symbol: 'UNI',
    name: 'Uniswap',
    category: 'ERC-20 / EVM',
    networks: [
      {
        networkId: 'uni-erc20',
        networkName: 'Ethereum (ERC-20)',
        protocol: 'ERC-20',
        format: 'evm_hex',
        minDeposit: '0.5 UNI',
        confirmations: 12,
        estimatedTime: '~3 menit'
      }
    ]
  }
];

const HEX_CHARS = '0123456789abcdef';
const BECH32_CHARS = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BASE58_CHARS = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE64URL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

function deterministicString(seed: string, length: number, charset: string): string {
  let out = '';
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;

  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }

  for (let i = 0; i < length; i++) {
    h1 ^= (i + 1) * 0x9e3779b1;
    h1 = Math.imul(h1 ^ (h1 >>> 15), 0x2c1b3c6d);
    h2 ^= h1 + i * 31;
    h2 = Math.imul(h2 ^ (h2 >>> 13), 0x297a2d39);
    const combined = (h1 ^ h2) >>> 0;
    out += charset[combined % charset.length];
  }
  return out;
}

function deterministicDigits(seed: string, length: number): string {
  const digits = '1234567890';
  const raw = deterministicString(seed, length, digits);
  return raw.startsWith('0') ? '7' + raw.slice(1) : raw;
}

export function formatSingleNetworkAddress(
  userSeed: string,
  format: CryptoAssetSpec['networks'][number]['format'],
  networkId: string,
  nonce = 0
): { address: string; memo?: string } {
  const evmSeed = `GARUDA_EVM_WALLET:${userSeed}:n${nonce}`;
  const chainSeed = `GARUDA_CHAIN:${userSeed}:${networkId}:n${nonce}`;

  switch (format) {
    case 'btc_bech32':
      return { address: 'bc1q' + deterministicString(chainSeed, 38, BECH32_CHARS) };
    case 'ltc_bech32':
      return { address: 'ltc1q' + deterministicString(chainSeed, 38, BECH32_CHARS) };
    case 'ada_bech32':
      return { address: 'addr1q' + deterministicString(chainSeed, 52, BECH32_CHARS) };
    case 'evm_hex':
      return { address: '0x' + deterministicString(evmSeed, 40, HEX_CHARS) };
    case 'sui_hex':
      return { address: '0x' + deterministicString(chainSeed, 64, HEX_CHARS) };
    case 'near_hex':
      return { address: deterministicString(chainSeed, 64, HEX_CHARS) };
    case 'sol_base58':
      return { address: deterministicString(`GARUDA_SOL:${userSeed}:n${nonce}`, 44, BASE58_CHARS) };
    case 'trc20_base58':
      return { address: 'T' + deterministicString(`GARUDA_TRC20:${userSeed}:n${nonce}`, 33, BASE58_CHARS) };
    case 'xrp_base58':
      return {
        address: 'r' + deterministicString(chainSeed, 33, BASE58_CHARS),
        memo: deterministicDigits(`${chainSeed}:tag`, 9)
      };
    case 'doge_base58':
      return { address: 'D' + deterministicString(chainSeed, 33, BASE58_CHARS) };
    case 'dot_ss58':
      return { address: '1' + deterministicString(chainSeed, 47, BASE58_CHARS) };
    case 'ton_base64':
      return {
        address: 'UQ' + deterministicString(chainSeed, 46, BASE64URL_CHARS),
        memo: deterministicDigits(`${chainSeed}:memo`, 8)
      };
    default:
      return { address: '0x' + deterministicString(chainSeed, 40, HEX_CHARS) };
  }
}

export function generateAllUserCryptoWallets(
  uid: string,
  email?: string | null,
  nonces: Record<string, number> = {}
): CryptoAssetWallet[] {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const normalizedUid = (uid || '').trim();
  const userSeed = normalizedEmail || normalizedUid || 'demo_user';

  return SUPPORTED_CRYPTO_SPECS.map((spec) => {
    const networks: CryptoNetworkAddress[] = spec.networks.map((net) => {
      const nonce = nonces[net.networkId] || 0;
      const generated = formatSingleNetworkAddress(userSeed, net.format, net.networkId, nonce);
      return {
        networkId: net.networkId,
        networkName: net.networkName,
        protocol: net.protocol,
        address: generated.address,
        ...(net.needsMemo ? { memo: generated.memo, memoLabel: net.memoLabel || 'Memo' } : {}),
        minDeposit: net.minDeposit,
        confirmations: net.confirmations,
        estimatedTime: net.estimatedTime,
        nonce
      };
    });

    return {
      symbol: spec.symbol,
      name: spec.name,
      category: spec.category,
      networks,
      defaultNetworkId: networks[0]?.networkId || '',
      updatedAt: Date.now()
    };
  });
}

export function truncateAddress(addr: string, start = 8, end = 6): string {
  if (!addr || addr.length <= start + end + 3) return addr;
  return `${addr.slice(0, start)}...${addr.slice(-end)}`;
}
