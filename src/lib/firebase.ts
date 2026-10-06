import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider 
} from "firebase/auth";
import { getDatabase, goOnline } from "firebase/database";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC_BCg9v3GWguBcNXEwr8JCW1Z0nNgcoGU",
  authDomain: "brusa-crypto-garuda.firebaseapp.com",
  databaseURL: "https://brusa-crypto-garuda-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "brusa-crypto-garuda",
  storageBucket: "brusa-crypto-garuda.firebasestorage.app",
  messagingSenderId: "163946023429",
  appId: "1:163946023429:web:bb816e6bbac01f3638ea6c",
  measurementId: "G-7P8BVLWXP5"
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
export const firestore = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Safeguard against browser tab visibility changes and IndexedDB closing/hidden race conditions
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  // Reconnect Realtime Database when returning from background / hidden tab
  document.addEventListener('visibilitychange', () => {
    try {
      if (document.visibilityState === 'visible') {
        goOnline(db);
      }
    } catch {
      // Ignore reconnect attempt errors
    }
  });

  // Catch and prevent unhandled promise rejections from closing/hidden database states and permission restrictions
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = typeof reason === 'string' ? reason : (reason?.message || reason?.name || '');
    const lowerMsg = msg.toLowerCase();
    if (
      lowerMsg.includes('database is closing') ||
      lowerMsg.includes('database is closed') ||
      lowerMsg.includes('closing/hidden') ||
      lowerMsg.includes('indexed database') ||
      lowerMsg.includes('quotaexceedederror') ||
      lowerMsg.includes('permission denied') ||
      lowerMsg.includes('permission_denied') ||
      lowerMsg.includes('missing or insufficient permissions') ||
      lowerMsg.includes('insufficient permissions') ||
      lowerMsg.includes('permission-denied')
    ) {
      event.preventDefault();
      // Silently prevent unhandled rejection from bubbling up
    }
  });

  window.addEventListener('error', (event) => {
    const msg = event.message || (event.error && event.error.message) || '';
    const lowerMsg = typeof msg === 'string' ? msg.toLowerCase() : '';
    if (
      lowerMsg.includes('database is closing') ||
      lowerMsg.includes('database is closed') ||
      lowerMsg.includes('closing/hidden') ||
      lowerMsg.includes('indexed database') ||
      lowerMsg.includes('quotaexceedederror') ||
      lowerMsg.includes('permission denied') ||
      lowerMsg.includes('permission_denied') ||
      lowerMsg.includes('missing or insufficient permissions') ||
      lowerMsg.includes('insufficient permissions') ||
      lowerMsg.includes('permission-denied')
    ) {
      event.preventDefault();
      // Silently prevent database permission or backgrounding error from crashing the UI
    }
  });
}

export function initializeFirebase() {
  const currentDomain = typeof window !== 'undefined' ? window.location.hostname : '';
  console.log(`[Firebase] Initialized for project: ${firebaseConfig.projectId}`);
  console.log(`[Firebase] Current host domain: ${currentDomain}`);
  return { app, auth, db, firebaseConfig };
}
