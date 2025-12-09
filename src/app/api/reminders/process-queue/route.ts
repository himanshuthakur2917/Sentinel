import { sendFCMNotification } from "@/lib/notification/fcm-service";
import { getPendingNotifications, updateNotificationQueue } from "@/lib/notification/queue-service";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    // Verify cron secret for security
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET_TOKEN}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch pending notifications
    const notifications = await getPendingNotifications(50);
    console.log(`[Cron] Processing ${notifications.length} notifications`);

    if (notifications.length === 0) {
      return NextResponse.json({
        success: true,
        processed: 0,
        successful: 0,
        failed: 0,
      });
    }

    // Process in parallel with max concurrency
    const results = await Promise.allSettled(
      notifications.map(notification => sendFCMNotification(notification))
    );

    // update the notification queue status
    const reminderIds = notifications.map(notification => notification.reminder_id);
    const updatedReminders = await updateNotificationQueue(reminderIds);

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    console.log(`[Cron] Completed: ${successful} sent, ${failed} failed`);
    console.log(`[Cron] Updated ${updatedReminders?.length || 0} reminders`);

    return NextResponse.json({
      success: true,
      processed: notifications.length,
      successful,
      failed,
    });
  } catch (error: any) {
    console.error('[Cron] Error processing queue:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
