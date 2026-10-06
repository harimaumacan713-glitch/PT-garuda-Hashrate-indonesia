importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyC_BCg9v3GWguBcNXEwr8JCW1Z0nNgcoGU",
  authDomain: "stockbit-d0c3c.firebaseapp.com",
  databaseURL: "https://stockbit-d0c3c-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "stockbit-d0c3c",
  storageBucket: "stockbit-d0c3c.firebasestorage.app",
  messagingSenderId: "484431894563",
  appId: "1:484431894563:web:5d2b77e8fb121f1d1b0ff4"
});

const messaging = firebase.messaging();
const recentMsgTimestamps = new Map();

messaging.onBackgroundMessage((payload) => {
  const origin = self.location.origin;
  const logoUrl = `${origin}/logo.jpg`;

  const notificationTitle = payload.notification?.title || payload.data?.title || 'Penarikan Berhasil';
  const notificationBody = payload.notification?.body || payload.data?.body || 'Penarikan Berhasil dari Brusa Stock Crypto Sekuritas .';

  // Anti-Spam: Throttle duplicate messages within 2.5 seconds
  const key = `${notificationTitle}_${notificationBody}`;
  const now = Date.now();
  if (now - (recentMsgTimestamps.get(key) || 0) < 2500) {
    return;
  }
  recentMsgTimestamps.set(key, now);

  const notificationOptions = {
    body: notificationBody,
    icon: payload.notification?.icon || payload.data?.icon || logoUrl,
    badge: payload.notification?.badge || payload.data?.badge || logoUrl,
    vibrate: [200, 100, 200],
    tag: 'brusa-push',
    renotify: false,
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
