// Browser helpers: request permission, get FCM token
import { getMessaging, getToken, onMessage, deleteToken } from "firebase/messaging";
import { getFirebaseClientApp } from "./client";

export async function requestNotificationPermission() {
  const permission = await Notification.requestPermission();
  return permission === "granted";
}

export async function getFCMToken() {
  console.log("[FCM] Getting FCM token...");
  
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
  if (!vapidKey) {
    console.error("[FCM] ❌ NEXT_PUBLIC_FIREBASE_VAPID_KEY not set!");
    throw new Error("NEXT_PUBLIC_FIREBASE_VAPID_KEY not set");
  }
  console.log("[FCM] ✅ VAPID key found:", vapidKey.substring(0, 20) + "...");

  try {
    // Wait for service worker to be ready
    if (!('serviceWorker' in navigator)) {
      throw new Error("Service Worker not supported");
    }
    
    const registration = await navigator.serviceWorker.ready;
    console.log("[FCM] ✅ Service Worker ready:", registration.scope);
    
    const app = getFirebaseClientApp();
    console.log("[FCM] ✅ Firebase app initialized");
    
    const messaging = getMessaging(app);
    console.log("[FCM] ✅ Messaging instance created");
    
    console.log("[FCM] Requesting FCM token with VAPID key and service worker...");
    const currentToken = await getToken(messaging, { 
      vapidKey,
      serviceWorkerRegistration: registration 
    });
    
    if (currentToken) {
      console.log("[FCM] ✅ FCM token obtained:", currentToken.substring(0, 20) + "...");
      return currentToken;
    } else {
      console.warn("[FCM] ⚠️ No token received from Firebase");
      return undefined;
    }
  } catch (err) {
    console.error("[FCM] ❌ Failed to get FCM token:", err);
    if (err instanceof Error) {
      console.error("[FCM] Error details:", err.message, err.stack);
    }
    return undefined;
  }
}

export async function deleteFCMToken() {
  const app = getFirebaseClientApp();
  const messaging = getMessaging(app);
  try {
    const currentToken = await getToken(messaging);
    if (currentToken) {
      await deleteToken(messaging);
      return true;
    }
    return false;
  } catch (err) {
    console.error("Failed to delete FCM token", err);
    return false;
  }
}

export function onForegroundMessage(handler: (payload: any) => void) {
  const app = getFirebaseClientApp();
  const messaging = getMessaging(app);
  return onMessage(messaging, handler);
}
