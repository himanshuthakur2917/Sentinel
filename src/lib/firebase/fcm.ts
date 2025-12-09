import admin from "./server";

export type NotificationPayload = {
  title: string;
  body?: string;
  icon?: string;
  badge?: string;
  clickAction?: string; // url
  data?: Record<string, string>;
};

export async function sendToTokens(
  tokens: string[],
  payload: NotificationPayload
) {
  if (!tokens?.length) return { successCount: 0, failureCount: 0 };

  // Convert data object values to strings (FCM requirement)
  const dataAsStrings: Record<string, string> = {};
  if (payload.data) {
    Object.keys(payload.data).forEach(key => {
      dataAsStrings[key] = String(payload.data![key]);
    });
  }

const message : admin.messaging.MulticastMessage = {
  tokens : tokens,
  data: {
    title: payload.title,
    body: payload.body || "",
    icon: payload.icon || "/icons/sentinel-notification-icon.png",
    badge: payload.badge || payload.icon || "/icons/sentinel-notification-icon.png",
    clickAction: payload.clickAction || "/",
    ...dataAsStrings, // any extra data
  },
  webpush: {
    fcmOptions: {
      link: payload.clickAction || "/",
    },
  },
  android: {
     notification: {
      clickAction: payload.clickAction,
      icon: payload.icon,
    },
  },
  apns: {
    payload: {
      aps: {
        category: payload.clickAction || undefined,
      },
    },
  },
};


  console.log("[FCM] Sending message:", JSON.stringify(message, null, 2));

  const res = await admin.messaging().sendEachForMulticast(message);
  
  console.log("[FCM] Send result:", {
    successCount: res.successCount,
    failureCount: res.failureCount,
  });

  return res; // contains successCount, failureCount, responses
}

export async function sendToTopic(topic: string, payload: NotificationPayload) {
  const message = {
    topic,
    notification: {
      title: payload.title,
      body: payload.body,
      image: payload.icon,
    },
    data: payload.data || {},
  };
  const result = await admin.messaging().send(message);
  return result;
}

/**
 * Queue a notification via QStash for scheduled/delayed delivery
 * Use this for scheduled reminders or when you need guaranteed delivery
 *
 * @param tokens - FCM device tokens
 * @param payload - Notification payload
 * @param scheduledTime - Optional: when to send (defaults to immediate)
 * @returns QStash message ID
 */
export async function queueNotification(
  tokens: string[],
  payload: NotificationPayload,
  scheduledTime?: Date | string
) {
  // Import dynamically to avoid circular dependencies
  const { enqueueNotification } = await import("./qstash");

  return enqueueNotification({
    tokens,
    payload,
    scheduledTime,
  });
}
