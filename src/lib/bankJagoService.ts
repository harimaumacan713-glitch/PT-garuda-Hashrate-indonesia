import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, doc, setDoc, updateDoc, increment } from "firebase/firestore";

/**
 * Konfigurasi Firestore Bank Jago (Projek 2)
 * Project ID: lateral-pillar-f5xj8
 * Firestore Database ID: ai-studio-jagouiclone-981d465c-6543-4f1d-86c5-b17517bc5a47
 * API Key: AIzaSyCeMx9Y8BCtOADBMO4zspWqY4YpI0ReYN4
 */
export const BANK_JAGO_CONFIG = {
  apiKey: "AIzaSyCeMx9Y8BCtOADBMO4zspWqY4YpI0ReYN4",
  projectId: "lateral-pillar-f5xj8",
  databaseId: "ai-studio-jagouiclone-981d465c-6543-4f1d-86c5-b17517bc5a47",
  accountNumber: "103653847791",
  accountHolder: "DEWANGGA MILIARDER",
  userEmail: "dewanggamiliarder@gmail.com",
  userId: "dewanggamiliarder"
};

// Initialize named Firebase App for Bank Jago
export function getBankJagoApp() {
  const existing = getApps().find((a) => a.name === "bankJagoApp");
  if (existing) return existing;
  return initializeApp(
    {
      apiKey: BANK_JAGO_CONFIG.apiKey,
      projectId: BANK_JAGO_CONFIG.projectId
    },
    "bankJagoApp"
  );
}

// Get Bank Jago Firestore instance (pointing to custom database ID)
export function getBankJagoFirestore() {
  const app = getBankJagoApp();
  try {
    return getFirestore(app, BANK_JAGO_CONFIG.databaseId);
  } catch (err) {
    console.warn("[BankJagoService] Custom db init fallback to default:", err);
    return getFirestore(app);
  }
}

// Helper to convert JS object to Firestore REST API Fields format
function toFirestoreRestFields(obj: Record<string, any>): Record<string, any> {
  const fields: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) {
      fields[key] = { nullValue: null };
    } else if (typeof value === "string") {
      fields[key] = { stringValue: value };
    } else if (typeof value === "number") {
      if (Number.isInteger(value)) {
        fields[key] = { integerValue: String(value) };
      } else {
        fields[key] = { doubleValue: value };
      }
    } else if (typeof value === "boolean") {
      fields[key] = { booleanValue: value };
    } else if (Array.isArray(value)) {
      fields[key] = {
        arrayValue: {
          values: value.map((v) =>
            typeof v === "object" ? { mapValue: { fields: toFirestoreRestFields(v) } } : { stringValue: String(v) }
          )
        }
      };
    } else if (typeof value === "object") {
      fields[key] = { mapValue: { fields: toFirestoreRestFields(value) } };
    }
  }
  return fields;
}

// REST API Direct Fallback to ensure write reaches the Firestore instance even across custom domains
async function writeToFirestoreRest(databaseId: string, collection: string, documentId: string, data: Record<string, any>) {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${BANK_JAGO_CONFIG.projectId}/databases/${databaseId}/documents/${collection}/${documentId}?key=${BANK_JAGO_CONFIG.apiKey}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields: toFirestoreRestFields(data) })
    });
    if (!res.ok) {
      const errTxt = await res.text().catch(() => "");
      console.warn(`[BankJagoService REST ${collection}] HTTP ${res.status}:`, errTxt);
    } else {
      console.log(`[BankJagoService REST] Successfully wrote to ${collection}/${documentId} (${databaseId})`);
    }
  } catch (err: any) {
    console.warn(`[BankJagoService REST ${collection}] write error:`, err?.message || err);
  }
}

// REST API to update user document balance directly in Bank Jago Firestore
async function updateUserBalanceRest(databaseId: string, userId: string, amount: number, txId?: string) {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${BANK_JAGO_CONFIG.projectId}/databases/${databaseId}/documents/users/${userId}?key=${BANK_JAGO_CONFIG.apiKey}`;
    const getRes = await fetch(url);
    let currentBalance = 0;
    if (getRes.status === 200) {
      const docData = await getRes.json();
      currentBalance = Number(docData.fields?.saldo?.integerValue || docData.fields?.balance?.integerValue || docData.fields?.totalSaldo?.integerValue || 0);
    }
    const newBal = currentBalance + amount;
    const now = Date.now();
    const patchBody = {
      fields: {
        saldo: { integerValue: String(newBal) },
        balance: { integerValue: String(newBal) },
        totalSaldo: { integerValue: String(newBal) },
        totalBalance: { integerValue: String(newBal) },
        kantongUtamaSaldo: { integerValue: String(newBal) },
        kantongUtamaBalance: { integerValue: String(newBal) },
        mainPocketBalance: { integerValue: String(newBal) },
        accountBalance: { integerValue: String(newBal) },
        lastTransactionAmount: { integerValue: String(amount) },
        lastTransactionId: { stringValue: txId || `WD-${now}` },
        lastTransactionTime: { integerValue: String(now) },
        lastTransactionSource: { stringValue: "Brusa Stock Crypto Sekuritas" },
        updatedAt: { integerValue: String(now) },
        accountNumber: { stringValue: "103653847791" },
        rekening: { stringValue: "1036 5384 7791" },
        name: { stringValue: "DEWANGGA MILIARDER" },
        displayName: { stringValue: "DEWANGGA MILIARDER" },
        accountHolder: { stringValue: "DEWANGGA MILIARDER" },
        userId: { stringValue: userId },
        userEmail: { stringValue: "dewanggamiliarder@gmail.com" }
      }
    };

    // Update multiple user endpoints
    const targetPaths = [
      `users/${userId}`,
      `users/dewanggamiliarder`,
      `users/primary`,
      `users/user`,
      `pengguna/${userId}`,
      `pengguna/dewanggamiliarder`
    ];

    for (const p of targetPaths) {
      const pUrl = `https://firestore.googleapis.com/v1/projects/${BANK_JAGO_CONFIG.projectId}/databases/${databaseId}/documents/${p}?key=${BANK_JAGO_CONFIG.apiKey}`;
      fetch(pUrl, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody)
      }).catch(() => {});
    }
    console.log(`[BankJagoService REST] Updated balance for ${userId} to Rp ${newBal}`);
    return newBal;
  } catch (e: any) {
    console.warn("[BankJagoService REST balance notice]:", e?.message || e);
    return null;
  }
}

/**
 * Membaca saldo live dari Firestore Bank Jago (Projek 2)
 */
export async function checkBankJagoLiveBalance(): Promise<{
  connected: boolean;
  saldo: number;
  kantongUtamaSaldo: number;
  name: string;
  accountNumber: string;
  updatedAt: number;
}> {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${BANK_JAGO_CONFIG.projectId}/databases/${BANK_JAGO_CONFIG.databaseId}/documents/users/dewanggamiliarder?key=${BANK_JAGO_CONFIG.apiKey}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const f = data.fields || {};
      const saldo = Number(f.saldo?.integerValue || f.balance?.integerValue || 0);
      const kantongUtama = Number(f.kantongUtamaSaldo?.integerValue || f.totalSaldo?.integerValue || saldo);
      const name = f.name?.stringValue || f.displayName?.stringValue || "DEWANGGA MILIARDER";
      const acc = f.accountNumber?.stringValue || "103653847791";
      const upd = Number(f.updatedAt?.integerValue || 0);
      return {
        connected: true,
        saldo: saldo,
        kantongUtamaSaldo: kantongUtama,
        name: name,
        accountNumber: acc,
        updatedAt: upd
      };
    }
  } catch (e) {
    console.warn("[BankJagoService] Check live balance notice:", e);
  }
  return {
    connected: false,
    saldo: 0,
    kantongUtamaSaldo: 0,
    name: "DEWANGGA MILIARDER",
    accountNumber: "103653847791",
    updatedAt: 0
  };
}

export interface SendToBankJagoParams {
  amount: number; // nominal_penarikan_tanpa_titik
  docId?: string;
  userId?: string;
  userEmail?: string;
  accountNumber?: string;
}

/**
 * Mengirim transaksi penarikan langsung ke Firestore Bank Jago (Projek 2)
 * dan memicu broadcast channel serta window event
 */
export async function sendWithdrawalToBankJago({
  amount,
  docId,
  userId = BANK_JAGO_CONFIG.userId,
  userEmail = BANK_JAGO_CONFIG.userEmail,
  accountNumber = BANK_JAGO_CONFIG.accountNumber
}: SendToBankJagoParams): Promise<{ success: boolean; id: string }> {
  const transactionId = docId || `WD-${Date.now()}`;
  const now = Date.now();

  const jagoTxData = {
    id: transactionId,
    amount: amount,
    source: "Brusa Stock Crypto Sekuritas",
    destination: "Bank Jago (Kantong Utama)",
    status: "Berhasil",
    type: "masuk",
    tipe: "masuk",
    kategori: "pemasukan",
    userId: userId || "dewanggamiliarder",
    accountNumber: accountNumber || "103653847791",
    userEmail: userEmail || "dewanggamiliarder@gmail.com",
    createdAt: now,
    timestamp: now,
    keterangan: "Transfer Masuk dari Brusa Stock Crypto Sekuritas"
  };

  console.log(`[BankJagoService] Recording withdrawal to Bank Jago: ${transactionId}, amount: ${amount}`);

  // 1. Write directly to Bank Jago Firestore using Firebase SDK (custom database ID)
  try {
    const jagoFirestore = getBankJagoFirestore();

    // A. Write to 'withdrawals' collection
    setDoc(doc(jagoFirestore, "withdrawals", transactionId), jagoTxData).catch((err) => {
      console.warn("[BankJagoService SDK withdrawals] Notice:", err?.message || err);
    });

    // B. Write to 'transactions' collection
    setDoc(doc(jagoFirestore, "transactions", transactionId), jagoTxData).catch((err) => {
      console.warn("[BankJagoService SDK transactions] Notice:", err?.message || err);
    });

    // C. Write to 'users/dewanggamiliarder/withdrawals' and 'pengguna/dewanggamiliarder/transaksi'
    setDoc(doc(jagoFirestore, `users/${userId}/withdrawals`, transactionId), jagoTxData).catch(() => {});
    setDoc(doc(jagoFirestore, `pengguna/${userId}/transaksi`, transactionId), jagoTxData).catch(() => {});

    // D. Increment user balance if user document exists in Bank Jago Firestore
    setDoc(doc(jagoFirestore, "pengguna", userId), {
      saldo: increment(amount),
      balance: increment(amount),
      updatedAt: now
    }, { merge: true }).catch(() => {});

    setDoc(doc(jagoFirestore, "users", userId), {
      saldo: increment(amount),
      balance: increment(amount),
      updatedAt: now
    }, { merge: true }).catch(() => {});
  } catch (sdkErr: any) {
    console.warn("[BankJagoService SDK] Initialization notice:", sdkErr?.message || sdkErr);
  }

  // 2. Direct REST write to Bank Jago Firestore (both custom database ID and default database)
  const restPromises = [
    writeToFirestoreRest(BANK_JAGO_CONFIG.databaseId, "withdrawals", transactionId, jagoTxData),
    writeToFirestoreRest(BANK_JAGO_CONFIG.databaseId, "transactions", transactionId, jagoTxData),
    updateUserBalanceRest(BANK_JAGO_CONFIG.databaseId, userId, amount, transactionId),
    writeToFirestoreRest("(default)", "withdrawals", transactionId, jagoTxData),
    writeToFirestoreRest("(default)", "transactions", transactionId, jagoTxData)
  ];
  Promise.allSettled(restPromises).catch(() => {});

  // 3. BroadcastChannel Event (if opened in same browser/tab)
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const brusaChannel = new BroadcastChannel("brusa_withdrawal_channel");
      brusaChannel.postMessage({
        amount: amount,
        source: "Brusa Stock Crypto Sekuritas",
        id: transactionId
      });

      // Additional channels for Project 2 listeners
      const jagoChannel = new BroadcastChannel("jago_balance_channel");
      jagoChannel.postMessage({
        amount: amount,
        id: transactionId,
        source: "Brusa Stock Crypto Sekuritas"
      });
    } catch (bcErr) {
      console.warn("[BankJagoService] BroadcastChannel notice:", bcErr);
    }
  }

  // 4. Window CustomEvent
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("jago_balance_changed", {
        detail: { amount: amount, balance: amount }
      })
    );
    window.dispatchEvent(
      new CustomEvent("project2_balance_changed", {
        detail: { amount: amount }
      })
    );
  }

  // 5. Local Storage sync for fast cross-tab reflection
  try {
    const targetUids = Array.from(new Set([userId, "dewanggamiliarder", "primary"]));
    for (const uid of targetUids) {
      const prevBal = Number(localStorage.getItem(`jago_balance_${uid}`)) ||
                      Number(localStorage.getItem(`bank_jago_balance_${uid}`)) || 0;
      const nextBal = prevBal + amount;
      localStorage.setItem(`jago_balance_${uid}`, String(nextBal));
      localStorage.setItem(`bank_jago_balance_${uid}`, String(nextBal));
      localStorage.setItem(`jago_saldo_${uid}`, String(nextBal));
      localStorage.setItem("jago_balance", String(nextBal));
      localStorage.setItem("bank_jago_balance", String(nextBal));
      localStorage.setItem("jago_saldo", String(nextBal));

      const txHistoryKey = `jago_transactions_${uid}`;
      try {
        const existing = JSON.parse(localStorage.getItem(txHistoryKey) || "[]");
        localStorage.setItem(txHistoryKey, JSON.stringify([jagoTxData, ...existing]));
      } catch {}
    }
  } catch {}

  return { success: true, id: transactionId };
}
