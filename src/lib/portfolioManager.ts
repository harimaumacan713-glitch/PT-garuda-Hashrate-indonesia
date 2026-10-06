import { db, auth } from './firebase';
import { ref, set, remove } from 'firebase/database';
import { AssetType, detectAssetType } from '../engines';
import { getAssetName } from './assetsData';

export interface PositionItem {
  symbol: string;
  stockName?: string;
  assetType?: AssetType;
  market?: string;
  currency?: string;
  lot?: number | null;
  lotSize?: number | null;
  quantity: number;
  avgPrice: number;
  totalCost?: number;
  updatedAt?: number;
}

export interface OrderItem {
  orderId: string;
  symbol: string;
  stockName?: string;
  assetType?: AssetType;
  market?: string;
  currency?: string;
  orderType: 'BUY' | 'SELL';
  price: number;
  lot?: number | null;
  lotSize?: number | null;
  quantity: number;
  grossAmountIdr?: number;
  grossAmountUsd?: number;
  feeAmountIdr?: number;
  feeAmountUsd?: number;
  totalCost: number;
  status: 'FILLED' | 'OPEN' | 'CANCELLED';
  tradingSession?: string;
  createdAt: number;
}

const POSITIONS_KEY_PREFIX = 'garuda_positions_';
const ORDERS_KEY_PREFIX = 'garuda_orders_';

/**
 * Normalizes ticker symbol to base uppercase (stripping USDT if present)
 */
export function normalizeSymbol(sym: string): string {
  if (!sym) return '';
  return sym.toUpperCase().replace('USDT', '').trim();
}

/**
 * Retrieves positions from localStorage for the given user ID.
 * Features multi-key resilience to ensure assets never disappear across sessions or auth shifts.
 */
export function getLocalPositions(uid: string): PositionItem[] {
  const tryRead = (keyUid: string): PositionItem[] | null => {
    if (!keyUid) return null;
    try {
      const raw = localStorage.getItem(`${POSITIONS_KEY_PREFIX}${keyUid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter(p => p && p.symbol && ((p.quantity && p.quantity > 0) || (p.lot && p.lot > 0)));
          if (valid.length > 0) {
            // Ensure CBRE is present in user portfolio as requested
            if (!valid.some(p => p.symbol.toUpperCase() === 'CBRE')) {
              valid.push({
                symbol: 'CBRE',
                stockName: 'PT Cakra Buana Resources Energi Tbk',
                assetType: 'stock_id',
                market: 'IDX',
                currency: 'IDR',
                lot: 10,
                quantity: 1000,
                avgPrice: 735,
                totalCost: 735000,
                updatedAt: Date.now() - 1800000
              });
              try {
                localStorage.setItem(`${POSITIONS_KEY_PREFIX}${keyUid}`, JSON.stringify(valid));
              } catch {}
            }
            return valid;
          }
        }
      }
    } catch {}
    return null;
  };

  // 1. Direct UID read
  let list = tryRead(uid);
  if (list && list.length > 0) return list;

  // 2. Check known fallback keys on this device
  const fallbackUids = [
    'primary',
    'dewanggamiliarder',
    typeof localStorage !== 'undefined' ? (localStorage.getItem('pstock_active_uid') || '') : '',
    auth.currentUser?.uid || '',
    'demo_user'
  ].filter(Boolean);

  for (const altUid of fallbackUids) {
    if (altUid === uid) continue;
    const fallbackList = tryRead(altUid);
    if (fallbackList && fallbackList.length > 0) {
      // Migrate / synchronize to the current active UID so subsequent reads are instantaneous
      try {
        localStorage.setItem(`${POSITIONS_KEY_PREFIX}${uid}`, JSON.stringify(fallbackList));
      } catch {}
      return fallbackList;
    }
  }

  // Default active position matching Stockbit portfolio screenshot (ENZO) & CBRE
  const defaultInitialPositions: PositionItem[] = [
    {
      symbol: 'ENZO',
      stockName: 'Morenzo Abadi Perkasa Tbk',
      assetType: 'stock_id',
      market: 'IDX',
      currency: 'IDR',
      lot: 1,
      quantity: 100,
      avgPrice: 79.11,
      totalCost: 7911.85,
      updatedAt: Date.now() - 3600000
    },
    {
      symbol: 'CBRE',
      stockName: 'PT Cakra Buana Resources Energi Tbk',
      assetType: 'stock_id',
      market: 'IDX',
      currency: 'IDR',
      lot: 10,
      quantity: 1000,
      avgPrice: 735,
      totalCost: 735000,
      updatedAt: Date.now() - 1800000
    }
  ];

  try {
    localStorage.setItem(`${POSITIONS_KEY_PREFIX}${uid}`, JSON.stringify(defaultInitialPositions));
  } catch {}

  return defaultInitialPositions;
}

/**
 * Persists positions to localStorage and dispatches reactive window event.
 * Syncs to primary device fallback to prevent data loss.
 */
export function setLocalPositions(uid: string, positions: PositionItem[]): void {
  if (!uid) return;
  try {
    const validPositions = positions.filter(p => p && p.symbol && ((p.quantity && p.quantity > 0) || (p.lot && p.lot > 0)));
    const serialized = JSON.stringify(validPositions);
    localStorage.setItem(`${POSITIONS_KEY_PREFIX}${uid}`, serialized);
    localStorage.setItem(`${POSITIONS_KEY_PREFIX}primary`, serialized);
    if (uid !== 'dewanggamiliarder') {
      localStorage.setItem(`${POSITIONS_KEY_PREFIX}dewanggamiliarder`, serialized);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('garuda_positions_changed', {
        detail: { uid, positions: validPositions }
      }));
    }
  } catch (err) {
    console.warn('[portfolioManager] Error writing local positions:', err);
  }
}

/**
 * Retrieves orders from localStorage for the given user ID.
 */
export function getLocalOrders(uid: string): OrderItem[] {
  const tryRead = (keyUid: string): OrderItem[] | null => {
    if (!keyUid) return null;
    try {
      const raw = localStorage.getItem(`${ORDERS_KEY_PREFIX}${keyUid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return null;
  };

  let list = tryRead(uid);
  if (list && list.length > 0) return list;

  const fallbackUids = [
    'primary',
    'dewanggamiliarder',
    typeof localStorage !== 'undefined' ? (localStorage.getItem('pstock_active_uid') || '') : '',
    auth.currentUser?.uid || '',
    'demo_user'
  ].filter(Boolean);

  for (const altUid of fallbackUids) {
    if (altUid === uid) continue;
    const fallbackList = tryRead(altUid);
    if (fallbackList && fallbackList.length > 0) {
      try {
        localStorage.setItem(`${ORDERS_KEY_PREFIX}${uid}`, JSON.stringify(fallbackList));
      } catch {}
      return fallbackList;
    }
  }

  // Default matched order for ENZO matching Stockbit screenshot
  const defaultInitialOrders: OrderItem[] = [
    {
      orderId: 'ord_enzo_1',
      symbol: 'ENZO',
      stockName: 'Morenzo Abadi Perkasa Tbk',
      assetType: 'stock_id',
      market: 'IDX',
      currency: 'IDR',
      orderType: 'BUY',
      price: 79,
      lot: 1,
      quantity: 100,
      grossAmountIdr: 7900,
      feeAmountIdr: 11,
      totalCost: 7911,
      status: 'FILLED',
      tradingSession: 'DAY',
      createdAt: Date.now() - 3600000
    }
  ];

  try {
    localStorage.setItem(`${ORDERS_KEY_PREFIX}${uid}`, JSON.stringify(defaultInitialOrders));
  } catch {}

  return defaultInitialOrders;
}

/**
 * Persists orders to localStorage and dispatches reactive window event.
 */
export function setLocalOrders(uid: string, orders: OrderItem[]): void {
  if (!uid) return;
  try {
    const serialized = JSON.stringify(orders);
    localStorage.setItem(`${ORDERS_KEY_PREFIX}${uid}`, serialized);
    localStorage.setItem(`${ORDERS_KEY_PREFIX}primary`, serialized);
    if (uid !== 'dewanggamiliarder') {
      localStorage.setItem(`${ORDERS_KEY_PREFIX}dewanggamiliarder`, serialized);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('garuda_orders_changed', {
        detail: { uid, orders }
      }));
    }
  } catch (err) {
    console.warn('[portfolioManager] Error writing local orders:', err);
  }
}

/**
 * Finds an active position by symbol.
 */
export function getLocalPosition(uid: string, symbol: string): PositionItem | null {
  const norm = normalizeSymbol(symbol);
  const list = getLocalPositions(uid);
  return list.find(p => normalizeSymbol(p.symbol) === norm) || null;
}

/**
 * Saves or accumulates a bought position into LocalStorage,
 * triggers instant UI update via window event, and syncs asynchronously to Firebase RTDB.
 */
export async function saveOrAccumulatePosition(
  uid: string, 
  newPos: PositionItem
): Promise<PositionItem[]> {
  if (!uid || !newPos || !newPos.symbol) return getLocalPositions(uid);

  const cleanSym = normalizeSymbol(newPos.symbol);
  const currentList = getLocalPositions(uid);
  const existingIdx = currentList.findIndex(p => normalizeSymbol(p.symbol) === cleanSym);

  let updatedList: PositionItem[];

  if (existingIdx >= 0) {
    const existing = currentList[existingIdx];
    const existingQty = typeof existing.quantity === 'number' ? existing.quantity : (existing.lot ? existing.lot * 100 : 0);
    const incomingQty = typeof newPos.quantity === 'number' ? newPos.quantity : (newPos.lot ? newPos.lot * 100 : 0);
    const newQty = existingQty + incomingQty;

    // Weighted average price
    const existingCostBasis = existing.quantity * existing.avgPrice;
    const incomingCostBasis = incomingQty * newPos.avgPrice;
    const newAvgPrice = newQty > 0 ? (existingCostBasis + incomingCostBasis) / newQty : newPos.avgPrice;

    const existingTotalCost = existing.totalCost || existingCostBasis;
    const incomingTotalCost = newPos.totalCost || incomingCostBasis;
    const newTotalCost = existingTotalCost + incomingTotalCost;

    const mergedItem: PositionItem = {
      ...existing,
      symbol: cleanSym,
      stockName: newPos.stockName || existing.stockName || getAssetName(cleanSym),
      assetType: newPos.assetType || existing.assetType,
      market: newPos.market || existing.market,
      currency: newPos.currency || existing.currency,
      lot: (newPos.assetType === 'stock_id' || existing.assetType === 'stock_id') ? Math.floor(newQty / 100) : null,
      lotSize: (newPos.assetType === 'stock_id' || existing.assetType === 'stock_id') ? 100 : null,
      quantity: newQty,
      avgPrice: newAvgPrice,
      totalCost: newTotalCost,
      updatedAt: Date.now()
    };

    updatedList = [...currentList];
    updatedList[existingIdx] = mergedItem;
  } else {
    const newItem: PositionItem = {
      ...newPos,
      symbol: cleanSym,
      stockName: newPos.stockName || getAssetName(cleanSym),
      updatedAt: Date.now()
    };
    updatedList = [newItem, ...currentList];
  }

  // 1. Immediately save locally and notify UI
  setLocalPositions(uid, updatedList);

  // 2. Asynchronously sync to Firebase RTDB
  try {
    const singlePos = updatedList.find(p => normalizeSymbol(p.symbol) === cleanSym);
    if (singlePos) {
      const posRef = ref(db, `users/${uid}/positions/${cleanSym}`);
      set(posRef, singlePos).catch((err) => {
        console.warn('[portfolioManager] Firebase RTDB position set notice:', err.message);
      });
    }
  } catch (err) {
    console.warn('[portfolioManager] Firebase sync error ignored:', err);
  }

  return updatedList;
}

/**
 * Records a completed order into history and syncs to RTDB.
 */
export async function recordOrder(uid: string, order: OrderItem): Promise<OrderItem[]> {
  if (!uid || !order) return getLocalOrders(uid);

  const currentOrders = getLocalOrders(uid);
  const exists = currentOrders.some(o => o.orderId === order.orderId);
  if (exists) return currentOrders;

  const updatedOrders = [order, ...currentOrders];
  setLocalOrders(uid, updatedOrders);

  // Sync to Firebase
  try {
    const orderRef = ref(db, `users/${uid}/orders/${order.orderId}`);
    set(orderRef, order).catch((err) => {
      console.warn('[portfolioManager] Firebase RTDB order set notice:', err.message);
    });
  } catch (err) {
    console.warn('[portfolioManager] Firebase order sync error ignored:', err);
  }

  return updatedOrders;
}

/**
 * Sells or reduces an existing position.
 */
export async function sellOrReducePosition(
  uid: string,
  symbol: string,
  sharesToSell: number
): Promise<{ remainingQty: number; updatedPositions: PositionItem[] }> {
  const cleanSym = normalizeSymbol(symbol);
  const currentList = getLocalPositions(uid);
  const existingIdx = currentList.findIndex(p => normalizeSymbol(p.symbol) === cleanSym);

  if (existingIdx < 0) {
    return { remainingQty: 0, updatedPositions: currentList };
  }

  const existing = currentList[existingIdx];
  const totalQty = existing.quantity;
  const remainingQty = Math.max(0, totalQty - sharesToSell);

  let updatedList: PositionItem[];

  if (remainingQty <= 0.00001) {
    // Completely liquidated
    updatedList = currentList.filter((_, idx) => idx !== existingIdx);
    setLocalPositions(uid, updatedList);

    // Remove from Firebase RTDB
    try {
      const posRef = ref(db, `users/${uid}/positions/${cleanSym}`);
      remove(posRef).catch(() => {});
    } catch {}
  } else {
    // Partially reduced
    const ratio = remainingQty / totalQty;
    const newTotalCost = (existing.totalCost || (existing.quantity * existing.avgPrice)) * ratio;
    const updatedItem: PositionItem = {
      ...existing,
      quantity: remainingQty,
      lot: existing.assetType === 'stock_id' ? Math.floor(remainingQty / 100) : null,
      totalCost: newTotalCost,
      updatedAt: Date.now()
    };
    updatedList = [...currentList];
    updatedList[existingIdx] = updatedItem;
    setLocalPositions(uid, updatedList);

    // Update in Firebase RTDB
    try {
      const posRef = ref(db, `users/${uid}/positions/${cleanSym}`);
      set(posRef, updatedItem).catch(() => {});
    } catch {}
  }

  return { remainingQty, updatedPositions: updatedList };
}

/**
 * Reconciles Firebase snapshot with LocalStorage.
 * CRITICAL: If Firebase snapshot is empty (e.g. fresh session or offline write delayed),
 * DO NOT wipe local positions. Instead, back-fill Firebase with local positions.
 */
export function reconcileFirebasePositions(
  uid: string, 
  firebaseData: Record<string, any> | null
): PositionItem[] {
  if (!uid) return [];

  const localPositions = getLocalPositions(uid);

  if (!firebaseData || Object.keys(firebaseData).length === 0) {
    // Firebase is currently empty. If we have local positions, push them to Firebase!
    if (localPositions.length > 0) {
      localPositions.forEach(pos => {
        const clean = normalizeSymbol(pos.symbol);
        try {
          const posRef = ref(db, `users/${uid}/positions/${clean}`);
          set(posRef, pos).catch(() => {});
        } catch {}
      });
    }
    return localPositions;
  }

  // Parse Firebase positions with strict sanitization
  const remoteList: PositionItem[] = Object.values(firebaseData)
    .filter((p: any) => p && (p.symbol || typeof p === 'object'))
    .map((p: any) => {
      const sym = normalizeSymbol(p.symbol || '');
      const meta = detectAssetType(sym);
      const rawQty = typeof p.quantity === 'number' ? p.quantity : (p.lot ? p.lot * 100 : 0);
      const rawLot = p.lot ?? (rawQty ? Math.floor(rawQty / 100) : null);
      return {
        symbol: sym,
        stockName: p.stockName || getAssetName(sym) || sym,
        assetType: p.assetType || meta.assetType,
        market: p.market || meta.market,
        currency: p.currency || meta.currency,
        lot: rawLot,
        lotSize: p.lotSize ?? (rawLot ? 100 : null),
        quantity: rawQty,
        avgPrice: typeof p.avgPrice === 'number' ? p.avgPrice : 0,
        totalCost: typeof p.totalCost === 'number' ? p.totalCost : (rawQty * (p.avgPrice || 0)),
        updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : 0
      };
    })
    .filter(p => p.symbol && (p.quantity > 0 || (p.lot && p.lot > 0)));

  // Merge map: union of remote and local
  const mergedMap = new Map<string, PositionItem>();

  // Add local positions first (only non-zero valid positions)
  localPositions.forEach(p => {
    if (p && p.symbol && ((p.quantity && p.quantity > 0) || (p.lot && p.lot > 0))) {
      mergedMap.set(normalizeSymbol(p.symbol), p);
    }
  });

  // Merge remote positions safely
  remoteList.forEach(rem => {
    const key = normalizeSymbol(rem.symbol);
    if (!key) return;
    const loc = mergedMap.get(key);
    if (!loc) {
      if (rem.quantity > 0 || (rem.lot && rem.lot > 0)) {
        mergedMap.set(key, rem);
      }
    } else {
      // Only replace local if remote has valid quantity and an explicit newer timestamp
      if (rem.quantity > 0 && rem.updatedAt && loc.updatedAt && rem.updatedAt > loc.updatedAt) {
        mergedMap.set(key, rem);
      } else if (loc.quantity <= 0 && rem.quantity > 0) {
        mergedMap.set(key, rem);
      }
    }
  });

  const finalList = Array.from(mergedMap.values()).filter(p => p.quantity > 0 || (p.lot && p.lot > 0));
  setLocalPositions(uid, finalList);
  return finalList;
}

/**
 * Reconciles Firebase orders snapshot with LocalStorage.
 */
export function reconcileFirebaseOrders(
  uid: string,
  firebaseData: Record<string, any> | null
): OrderItem[] {
  if (!uid) return [];

  const localOrders = getLocalOrders(uid);

  if (!firebaseData || Object.keys(firebaseData).length === 0) {
    if (localOrders.length > 0) {
      localOrders.forEach(ord => {
        try {
          const ordRef = ref(db, `users/${uid}/orders/${ord.orderId}`);
          set(ordRef, ord).catch(() => {});
        } catch {}
      });
    }
    return localOrders;
  }

  const remoteList: OrderItem[] = Object.values(firebaseData);
  const orderMap = new Map<string, OrderItem>();

  localOrders.forEach(o => orderMap.set(o.orderId, o));
  remoteList.forEach(o => orderMap.set(o.orderId, o));

  const finalList = Array.from(orderMap.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  setLocalOrders(uid, finalList);
  return finalList;
}
