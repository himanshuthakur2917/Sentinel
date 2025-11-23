self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    // ignore
  }

  const title = data.title || 'Reminder';
  const options = {
    body: data.body || '',
    icon: '/window.svg',
    badge: '/window.svg',
    data,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = '/reminders';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsArr) => {
      const client = clientsArr.find((c) => c.url.includes(url));
      if (client) return client.focus();
      return self.clients.openWindow(url);
    }),
  );
});
