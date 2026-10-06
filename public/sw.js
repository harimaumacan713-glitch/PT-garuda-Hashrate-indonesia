// Service Worker for Android & Browser Push Notifications
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Cache for notification throttling to prevent spam
const recentPushTimestamps = new Map();

// Handle incoming push messages
self.addEventListener('push', (event) => {
  const origin = self.location.origin;
  const logoUrl = `${origin}/logo.jpg`;

  let data = {
    title: 'Penarikan Berhasil',
    body: 'Penarikan Berhasil Rp500.000 dari Brusa Stock Crypto Sekuritas .',
    icon: logoUrl,
    badge: logoUrl,
    tag: 'brusa-notification'
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  // Anti-Spam: Throttle notifications with same tag within 2 seconds
  const notifKey = `${data.title}_${data.body}`;
  const now = Date.now();
  const lastTime = recentPushTimestamps.get(notifKey) || 0;
  if (now - lastTime < 2000) {
    console.log('[SW] Suppressing duplicate push notification spam');
    return;
  }
  recentPushTimestamps.set(notifKey, now);

  const options = {
    body: data.body,
    icon: data.icon || logoUrl,
    badge: data.badge || logoUrl,
    image: data.image,
    vibrate: [200, 100, 200],
    tag: data.tag || `brusa-${data.type || 'alert'}`,
    renotify: false,
    data: {
      url: '/'
    },
    actions: [
      { action: 'open', title: 'Buka Aplikasi' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});
