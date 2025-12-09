import { Client } from "@upstash/qstash";
import { NotificationPayload } from "./fcm";

// Initialize QStash client
const qstashClient = new Client({
  token: process.env.QSTASH_TOKEN!,
});

export type QueuedNotificationPayload = {
  tokens: string[];
  payload: NotificationPayload;
  scheduledTime?: Date | string;
};

/**
 * Enqueue a notification to be sent via QStash
 * This will trigger the webhook at /api/notifications/send
 *
 * @param notificationData - The notification payload with tokens
 * @returns QStash message ID
 */
export async function enqueueNotification(
  notificationData: QueuedNotificationPayload
) {
  const webhookUrl = `${
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  }/api/notifications/send`;

  const messageBody = {
    tokens: notificationData.tokens,
    payload: notificationData.payload,
  };

  // Development mode: bypass QStash if running on localhost
  const isLocalhost = webhookUrl.includes("localhost") || webhookUrl.includes("127.0.0.1");
  
  if (isLocalhost && process.env.NODE_ENV === "development") {
    console.log("[QStash Dev Mode] Bypassing QStash, calling webhook directly");
    
    // Call the webhook directly instead of going through QStash
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messageBody),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("[QStash Dev Mode] Webhook error:", errorText);
        throw new Error(`Webhook failed: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log("[QStash Dev Mode] Notification sent immediately:", result);
      
      // Return a valid UUID for dev mode
      return crypto.randomUUID();
    } catch (error) {
      console.error("[QStash Dev Mode] Failed to send notification:", error);
      throw error;
    }
  }

  // Production mode: use QStash
  // If no scheduled time, send immediately
  if (!notificationData.scheduledTime) {
    const result = await qstashClient.publishJSON({
      url: webhookUrl,
      body: messageBody,
    });

    return result.messageId;
  }

  // Schedule for later
  const scheduleTime =
    typeof notificationData.scheduledTime === "string"
      ? new Date(notificationData.scheduledTime)
      : notificationData.scheduledTime;

  const delayInSeconds = Math.max(
    0,
    Math.floor((scheduleTime.getTime() - Date.now()) / 1000)
  );

  const result = await qstashClient.publishJSON({
    url: webhookUrl,
    body: messageBody,
    delay: delayInSeconds,
  });

  return result.messageId;
}

/**
 * Schedule a notification for a specific time
 * @param notificationData - The notification payload with tokens
 * @param scheduledTime - When to send the notification
 * @returns QStash message ID
 */
export async function scheduleNotification(
  tokens: string[],
  payload: NotificationPayload,
  scheduledTime: Date | string
) {
  return enqueueNotification({
    tokens,
    payload,
    scheduledTime,
  });
}

/**
 * Batch enqueue multiple notifications
 * Useful for sending scheduled reminders to multiple users
 */
export async function batchEnqueueNotifications(
  notifications: QueuedNotificationPayload[]
) {
  const results = await Promise.allSettled(
    notifications.map((notif) => enqueueNotification(notif))
  );

  return {
    successful: results.filter((r) => r.status === "fulfilled").length,
    failed: results.filter((r) => r.status === "rejected").length,
    results,
  };
}
