import { NotificationQueueItem } from "@/types/notification";
import { messaging } from "../firebase/server";
import { supabaseAdmin } from "../supabase/admin";
import admin from "firebase-admin";

export async function sendFCMNotification(notification: NotificationQueueItem) {
  try {
    // Send data-only message to avoid duplicate notifications with service workers
    const message: admin.messaging.Message = {
      token: notification.fcm_token,
      data: {
        title: notification.title,
        body: notification.body,
        reminder_id: notification.reminder_id || '',
        notification_type: notification.notification_type,
        ...(notification.data ? Object.fromEntries(
          Object.entries(notification.data).map(([k, v]) => [k, String(v)])
        ) : {}),
      },
      android: {
        priority: (notification.priority === 0 ? 'high' : 'normal') as 'high' | 'normal',
      },
      apns: {
        payload: {
          aps: {
            contentAvailable: true,
          },
        },
      },
    };

    const response = await messaging.send(message);
    
    // Update notification status
    await supabaseAdmin
      .from('notification_queue')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
      })
      .eq('id', notification.id);

    console.log('[FCM] Successfully sent:', response);
    return { success: true, response };
  } catch (error: any) {
    console.error('[FCM] Error sending notification:', error);
    
    // Update with error
    await supabaseAdmin
      .from('notification_queue')
      .update({
        status: notification.retry_count >= notification.max_retries ? 'failed' : 'pending',
        retry_count: notification.retry_count + 1,
        error_message: error.message,
      })
      .eq('id', notification.id);

    throw error;
  }
}