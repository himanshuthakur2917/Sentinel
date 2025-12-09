import { getUserFCMTokens, createNotification } from "./db";
import { queueNotification as queueFCMNotification } from "./fcm";

/**
 * Helper function to send notification to a user by userId
 * Automatically fetches user's devices and queues notification
 */
export async function sendNotificationToUser(
  userId: string,
  notification: {
    title: string;
    body?: string;
    icon?: string;
    clickAction?: string;
    data?: Record<string, string>;
    reminderId?: string;
  },
  scheduledTime?: Date | string
) {
  // Get user's FCM tokens from database
  const tokens = await getUserFCMTokens(userId);

  if (tokens.length === 0) {
    console.warn(`No valid devices found for user ${userId}`);
    return null;
  }

  // Create notification record
  const notificationRecord = await createNotification({
    title: notification.title,
    body: notification.body,
    iconUrl: notification.icon,
    clickActionUrl: notification.clickAction,
    createdBy: userId,
    reminderId: notification.reminderId,
  });

  // Queue notification via QStash
  const messageId = await queueFCMNotification(
    tokens,
    {
      title: notification.title,
      body: notification.body,
      icon: notification.icon,
      clickAction: notification.clickAction,
      data: {
        ...notification.data,
        notificationId: notificationRecord.id,
      },
    },
    scheduledTime
  );

  console.log(
    `[Notification Helper] Sent notification ${notificationRecord.id} to user ${userId} (${tokens.length} devices)`
  );

  return {
    notificationId: notificationRecord.id,
    messageId,
    deviceCount: tokens.length,
  };
}

/**
 * Helper function to send notification to multiple users
 */
export async function sendNotificationToUsers(
  userIds: string[],
  notification: {
    title: string;
    body?: string;
    icon?: string;
    clickAction?: string;
    data?: Record<string, string>;
    reminderId?: string;
  },
  scheduledTime?: Date | string
) {
  const results = await Promise.allSettled(
    userIds.map((userId) =>
      sendNotificationToUser(userId, notification, scheduledTime)
    )
  );

  const successful = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  console.log(
    `[Notification Helper] Batch send complete: ${successful} successful, ${failed} failed`
  );

  return {
    successful,
    failed,
    results,
  };
}
