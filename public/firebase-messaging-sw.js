importScripts("https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js");
importScripts("https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js");

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyB7tjWv9udSVQ8GA7zPOXcbn44YodKXZ3s",
  authDomain: "sentinel-push-notification.firebaseapp.com",
  projectId: "sentinel-push-notification",
  storageBucket: "sentinel-push-notification.firebasestorage.app",
  messagingSenderId: "764216325256",
  appId: "1:764216325256:web:fe65279363468964881b3d",
  measurementId: "G-32XWBMTQH0",
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

console.log("[SW] Firebase messaging initialized");

messaging.onBackgroundMessage((payload) => {
  console.log("[SW] 🔔 Background message received:", payload);

  try {
    // All relevant info now comes from payload.data
    const data = payload.data || {};

    const notificationTitle = data.title || "Notification";
    const notificationOptions = {
      requireInteraction: true,
      body: data.body || "",
      icon: data.icon || "/icons/sentinel-notification-icon.png",
      badge: data.badge || "/icons/sentinel_maskable_icon_x512.png",
      actions: [
        { action: "open", title: "Open" },
        { action: "close", title: "Close" },
      ],
      data: {
        url: data.clickAction || "/", // Click action from payload
      },
    };

    console.log("[SW] Showing notification:", notificationTitle, notificationOptions);

    return self.registration.showNotification(notificationTitle, notificationOptions);
  } catch (error) {
    console.error("[SW] ❌ Error showing notification:", error);
  }
});

self.addEventListener("notificationclick", function (event) {
  console.log("[SW] Notification click received.");

  event.notification.close();

  const url = event.notification.data?.url;
  if (!url) return;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // Focus existing tab if URL already open
      for (const client of clientList) {
        if (client.url === url && "focus" in client) {
          return client.focus();
        }
      }

      // Otherwise open a new window/tab
      if (clients.openWindow) {
        console.log("[SW] Opening new window:", url);
        return clients.openWindow(url);
      }
    })
  );
});
