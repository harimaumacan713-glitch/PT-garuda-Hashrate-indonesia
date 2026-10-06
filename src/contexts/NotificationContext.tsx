import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { db, auth } from '../lib/firebase';
import { ref, onChildAdded, serverTimestamp, push, set } from 'firebase/database';
import { useAuth } from './AuthContext';

export interface PushNotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'withdraw' | 'deposit' | 'system' | 'trade';
  amount?: number;
  destination?: string;
  timestamp: number;
  read?: boolean;
}

interface NotificationContextType {
  notifications: PushNotificationItem[];
  activePush: PushNotificationItem | null;
  unreadCount: number;
  permissionStatus: NotificationPermission | 'unsupported';
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  showPushNotification: (notif: Omit<PushNotificationItem, 'id' | 'timestamp'>) => void;
  dismissPush: () => void;
  markAllAsRead: () => void;
  sendNotificationToUser: (uid: string, notif: Omit<PushNotificationItem, 'id' | 'timestamp'>) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function playNotificationSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    // Play a friendly, crisp two-tone mobile chime (like iOS/Android push sound)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';

    osc1.frequency.setValueAtTime(880, ctx.currentTime); // A5
    osc1.frequency.exponentialRampToValueAtTime(1318.51, ctx.currentTime + 0.12); // E6
    
    osc2.frequency.setValueAtTime(1318.51, ctx.currentTime + 0.12); // E6
    osc2.frequency.exponentialRampToValueAtTime(1760.00, ctx.currentTime + 0.35); // A6

    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.04);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.25);

    osc2.start(ctx.currentTime + 0.1);
    osc2.stop(ctx.currentTime + 0.55);
  } catch (e) {
    // AudioContext might be restricted until user interaction
  }
}

// Anti-spam throttling map: prevent duplicate notifications within cooldown period
const recentNotificationMap = new Map<string, number>();

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const activeUid = user?.uid || 'demo_user';

  const [notifications, setNotifications] = useState<PushNotificationItem[]>([]);
  const [activePush, setActivePush] = useState<PushNotificationItem | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission | 'unsupported'>('default');
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null);

  // Register Service Worker for system-level background and Android status bar notifications
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if ('Notification' in window) {
        setPermissionStatus(Notification.permission);
      } else {
        setPermissionStatus('unsupported');
      }

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
          .then((reg) => {
            console.log('Push Service Worker registered:', reg);
            setSwRegistration(reg);
          })
          .catch((err) => {
            console.warn('Service Worker registration skipped or failed:', err);
          });
      }
    }
  }, []);

  // Request browser Notification API permission when user interacts
  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined') {
      return 'unsupported';
    }

    if (!('Notification' in window)) {
      setPermissionStatus('unsupported');
      return 'unsupported';
    }

    // Modern browsers prohibit notification prompt inside sandboxed cross-origin iframes
    const isInsideIframe = typeof window !== 'undefined' && window.self !== window.top;
    if (isInsideIframe) {
      const current = Notification.permission || 'default';
      setPermissionStatus(current);
      return current;
    }

    try {
      // In modern browsers, Notification.requestPermission() returns a Promise
      const perm = await Notification.requestPermission();
      setPermissionStatus(perm);
      return perm;
    } catch (e: any) {
      console.warn('requestPermission notice:', e?.message || e);
      const current = Notification.permission || 'default';
      setPermissionStatus(current);
      return current;
    }
  }, []);

  const triggerDeviceFeedback = useCallback(async (title: string, message: string) => {
    // Anti-spam check for device feedback
    const notifKey = `${title}_${message}`;
    const now = Date.now();
    const lastTriggered = recentNotificationMap.get(notifKey) || 0;
    if (now - lastTriggered < 2500) {
      console.log('[Notification] Suppressing spam notification sound/push');
      return;
    }
    recentNotificationMap.set(notifKey, now);

    // 1. Play audio chime
    playNotificationSound();

    // 2. Mobile vibration (haptics)
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate([150, 80, 250]);
      } catch (e) {}
    }

    // 3. System Android / Browser notification via Service Worker
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const origin = window.location.origin;
      const logoUrl = `${origin}/logo.jpg`;

      const options: any = {
        body: message,
        icon: logoUrl,
        badge: logoUrl,
        vibrate: [200, 100, 200],
        tag: 'brusa-push-alert',
        renotify: false,
        data: {
          url: '/'
        }
      };

      try {
        if ('serviceWorker' in navigator) {
          const reg = swRegistration || await navigator.serviceWorker.ready;
          if (reg && reg.showNotification) {
            await reg.showNotification(title, options);
            return;
          }
        }
        // Fallback for desktop window notification
        new Notification(title, options);
      } catch (err) {
        console.warn('Native push notification error:', err);
      }
    }
  }, [swRegistration]);

  const showPushNotification = useCallback((notif: Omit<PushNotificationItem, 'id' | 'timestamp'>) => {
    // Anti-Spam: Prevent identical notifications from stacking rapidly within 2.5s
    const notifKey = `${notif.title}_${notif.message}_${notif.amount || ''}`;
    const now = Date.now();
    const lastTriggered = recentNotificationMap.get(notifKey) || 0;
    if (now - lastTriggered < 2500) {
      console.log('[Notification] Ignored duplicate showPushNotification trigger to prevent spam');
      return;
    }
    recentNotificationMap.set(notifKey, now);

    const newItem: PushNotificationItem = {
      ...notif,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      read: false
    };

    setActivePush(newItem);
    setNotifications(prev => [newItem, ...prev]);
    triggerDeviceFeedback(newItem.title, newItem.message);

    // Save to Firebase for persistence
    if (activeUid) {
      const notifRef = ref(db, `users/${activeUid}/notifications/${newItem.id}`);
      set(notifRef, {
        ...newItem,
        createdAt: serverTimestamp()
      }).catch((err) => {
        console.warn('[NotificationContext] Persistence notice:', err?.message || err);
      });
    }
  }, [activeUid, triggerDeviceFeedback]);

  const dismissPush = useCallback(() => {
    setActivePush(null);
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const sendNotificationToUser = useCallback(async (uid: string, notif: Omit<PushNotificationItem, 'id' | 'timestamp'>) => {
    const newItem: PushNotificationItem = {
      ...notif,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      read: false
    };

    if (uid === activeUid) {
      showPushNotification(notif);
    } else {
      const notifRef = ref(db, `users/${uid}/notifications/${newItem.id}`);
      await set(notifRef, {
        ...newItem,
        createdAt: serverTimestamp()
      });
    }
  }, [activeUid, showPushNotification]);

  // Realtime Firebase listener for incoming notifications
  useEffect(() => {
    // Only subscribe to user notifications if activeUid is valid and authenticated
    if (!activeUid || activeUid === 'demo_user' || !auth.currentUser) return;

    const notifsRef = ref(db, `users/${activeUid}/notifications`);
    const initTime = Date.now() - 5000; // Only trigger push popup for events occurring now onwards

    const unsubscribe = onChildAdded(
      notifsRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const item: PushNotificationItem = {
            id: snapshot.key || data.id || `notif_${Date.now()}`,
            title: data.title || 'Notifikasi Baru',
            message: data.message || '',
            type: data.type || 'system',
            amount: data.amount,
            destination: data.destination,
            timestamp: data.timestamp || Date.now(),
            read: data.read || false
          };

          // If newly added after page loaded, show active push banner
          // Avoid double triggering if this local instance just sent it
          const notifKey = `${item.title}_${item.message}`;
          const lastSent = recentNotificationMap.get(notifKey) || 0;
          const isLocallyTriggered = (Date.now() - lastSent) < 3000;

          if (item.timestamp >= initTime && !isLocallyTriggered) {
            setActivePush(item);
            triggerDeviceFeedback(item.title, item.message);
          }

          setNotifications(prev => {
            if (prev.some(p => p.id === item.id)) return prev;
            return [item, ...prev];
          });
        }
      },
      (error) => {
        console.warn('[NotificationContext] Realtime notifications listener notice:', error.message);
      }
    );

    return () => {
      try {
        unsubscribe();
      } catch {}
    };
  }, [activeUid, triggerDeviceFeedback]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        activePush,
        unreadCount,
        permissionStatus,
        requestNotificationPermission,
        showPushNotification,
        dismissPush,
        markAllAsRead,
        sendNotificationToUser
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}
