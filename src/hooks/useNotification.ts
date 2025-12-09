import { useEffect, useState } from "react";
import {
  requestNotificationPermission,
  getFCMToken,
  onForegroundMessage,
  deleteFCMToken,
} from "@/lib/firebase/messaging";
import { useToast } from "./useToast";

export default function useNotifications() {
  const [granted, setGranted] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const init = async () => {
      if (Notification.permission === "granted") {
        setGranted(true);
        // If permission is already granted, fetch the existing token
        try {
          const existingToken = await getFCMToken();
          if (existingToken) {
            setToken(existingToken);
            console.log("Existing FCM token retrieved:", existingToken);
          }
        } catch (error) {
          console.error("Failed to retrieve existing FCM token:", error);
        }
      } else if (Notification.permission === "denied") {
        setGranted(false);
      } else {
        setGranted(null);
      }

      // Listen for foreground messages
      const off = onForegroundMessage((payload) => {
        console.log("Foreground message", payload);
      });

      return () => off();
    };

    init();
  }, []);

  async function enable(userId: string) {
    const ok = await requestNotificationPermission();
    setGranted(ok);
    if (!ok) return null;

    const t = await getFCMToken();
    if (!t) return null;
    setToken(t);

    // send token to server to register
    try {
      setLoading(true);
      await fetch("/api/notifications/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: t, userId }),
      });
      setLoading(false);
      toast.success({
        title: "Notification enabled",
        description: "You will receive notifications in this device.",
      });
    } catch (e) {
      setLoading(false);
      toast.error({
        title: "Failed to register token",
        description: "Please try again later.",
      });
      console.error("Failed to register token", e);
    }

    return t;
  }

  async function disable(userId: string,fcmToken: string) {
    const success = await deleteFCMToken();
    if (success) {
      try {
        setLoading(true);
        await fetch("/api/notifications/register", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: fcmToken, userId }),
        });
        setLoading(false);
        toast.success({
          title: "Notification disabled",
          description: "You will not receive notifications in this device.",
        });
      } catch (e) {
        setLoading(false);
        toast.error({
          title: "Failed to disable notifications",
          description: "Please try again later.",
        });
        console.error("Failed to disable notifications", e);
      }
      setToken(null);
      setGranted(false);
    }
    return success;
  }

  /**
   * Queue a notification for later delivery via QStash
   * @param title - Notification title
   * @param body - Notification body
   * @param scheduledTime - When to send (optional, defaults to immediate)
   * @param options - Additional notification options
   */
  async function queueNotification(
    title: string,
    body?: string,
    scheduledTime?: Date | string,
    options?: {
      icon?: string;
      clickAction?: string;
      data?: Record<string, string>;
    }
  ) {
    if (!token) {
      console.error("No FCM token available to queue notification");
      return null;
    }

    try {
      const response = await fetch("/api/notifications/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tokens: [token],
          title,
          bodyText: body,
          scheduledTime,
          ...options,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to queue notification: ${response.statusText}`);
      }

      const result = await response.json();
      console.log("Notification queued:", result);
      return result.messageId;
    } catch (error) {
      console.error("Failed to queue notification:", error);
      return null;
    }
  }

  /**
   * Send an immediate notification (foreground only)
   * Note: This will only show if the app is in the foreground
   * For background notifications, use queueNotification
   */
  function sendImmediate(title: string, body?: string) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  }

  return {
    granted,
    loading,
    token,
    enable,
    disable,
    queueNotification,
    sendImmediate,
  } as const;
}
