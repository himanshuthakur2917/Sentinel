import { Reminder } from "@/types/reminder";
import { supabaseAdmin } from "../supabase/admin";
import { addToNotificationQueue } from "./queue-service";
import { NotificationType } from "@/types/notification";
import { computeNextTriggerAt } from "../utils/rrule";

export async function getUserFCMTokens(userId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from('user_devices')
    .select('fcm_token')
    .eq('user_id', userId)
    .eq('is_valid', true);

  if (error) {
    console.error('[Service] Error fetching FCM tokens:', error);
    return [];
  }

  return data.map(t => t.fcm_token);
}

// TODO : Implement this function when project management is added

// export async function getOrganizationUserTokens(organizationId: string): Promise<Array<{userId: string, fcmToken: string}>> {
//   const { data, error } = await supabaseAdmin
//     .from('user_fcm_tokens')
//     .select('user_id, fcm_token')
//     .eq('organization_id', organizationId)
//     .eq('is_active', true);

//   if (error) {
//     console.error('[Service] Error fetching org FCM tokens:', error);
//     return [];
//   }

//   return data.map(t => ({ userId: t.user_id, fcmToken: t.fcm_token }));
// }

export async function shouldSendPushNotification(reminder: Reminder): Promise<boolean> {
  // Check if 'push' is in the channels array
  return reminder.channels && reminder.channels.includes('push');
}

export async function sendReminderCreatedNotification(reminderId: string) {
  // Fetch reminder details
  const { data: reminder, error } = await supabaseAdmin
    .from('reminders')
    .select('*')
    .eq('id', reminderId)
    .is('deleted_at', null)
    .single();

  if (error || !reminder) {
    console.error('[Service] Reminder not found:', error);
    return;
  }

  // Check if push notifications are enabled for this reminder
  if (!await shouldSendPushNotification(reminder)) {
    console.log('[Service] Push notifications disabled for this reminder');
    return;
  }

  // Get FCM tokens for the creator
  const fcmTokens = reminder.user_id 
    ? await getUserFCMTokens(reminder.user_id) 
    : [];

  if (fcmTokens.length === 0) {
    console.log('[Service] No FCM tokens found for user');
    return;
  }

  // Queue immediate notification for each device
  const notifications = fcmTokens.map(token =>
    addToNotificationQueue({
      reminderId: reminder.id,
      userId: reminder.user_id!,
      organizationId: reminder.organization_id || undefined,
      fcmToken: token,
      title: 'Reminder Created',
      body: `"${reminder.title}" has been created`,
      notificationType: NotificationType.REMINDER_CREATED,
      scheduledFor: new Date(), // Send immediately
      priority: 1,
      data: {
        reminder_id: reminder.id,
        title: reminder.title,
        status: reminder.status,
        priority: reminder.priority,
      },
    })
  );

  await Promise.all(notifications);
  
  // Schedule trigger notification if next_trigger_at is set
  if (reminder.next_trigger_at) {
    await scheduleReminderTrigger(reminder);
  }

  // TODO : Notify assigned users if any (Implement when project management is added)

//   if (reminder.assigned_to && reminder.assigned_to.length > 0) {
//     await sendAssignmentNotifications(reminder);
//   }
}

export async function scheduleReminderTrigger(reminder: Reminder) {
  if (!reminder.next_trigger_at) {
    console.log('[Service] No next_trigger_at set for reminder');
    return;
  }

  // Check if push notifications are enabled
  if (!await shouldSendPushNotification(reminder)) {
    console.log('[Service] Push notifications disabled for this reminder');
    return;
  }

  const fcmTokens = reminder.user_id 
    ? await getUserFCMTokens(reminder.user_id) 
    : [];

  if (fcmTokens.length === 0) {
    console.log('[Service] No FCM tokens found for scheduling');
    return;
  }

  const triggerTime = new Date(reminder.next_trigger_at);
  
  // Queue notification for trigger time for each device
  const notifications = fcmTokens.map(token =>
    addToNotificationQueue({
      reminderId: reminder.id,
      userId: reminder.user_id!,
      organizationId: reminder.organization_id || undefined,
      fcmToken: token,
      title: reminder.description ? reminder.title : 'You have a reminder',
      body: reminder.description || reminder.title,
      notificationType: NotificationType.REMINDER_TRIGGERED,
      scheduledFor: triggerTime,
      priority: 0, // High priority for triggers
      data: {
        reminder_id: reminder.id,
        title: reminder.title,
        description: reminder.description,
        status: reminder.status,
        priority: reminder.priority,
        due_date: reminder.due_date,
        location_name: reminder.location_name,
        tags: reminder.tags?.join(',') || '',
      },
    })
  );

  await Promise.all(notifications);
  console.log(`[Service] Scheduled ${notifications.length} trigger notifications`);
}

// TODO : Implement this function when project management is added

// export async function sendAssignmentNotifications(reminder: Reminder) {
//   if (!reminder.assigned_to || reminder.assigned_to.length === 0) {
//     return;
//   }

//   // Check if push notifications are enabled
//   if (!await shouldSendPushNotification(reminder)) {
//     return;
//   }

//   for (const assignedUserId of reminder.assigned_to) {
//     const fcmTokens = await getUserFCMTokens(assignedUserId);
    
//     const notifications = fcmTokens.map(token =>
//       addToNotificationQueue({
//         reminderId: reminder.id,
//         userId: assignedUserId,
//         organizationId: reminder.organization_id || undefined,
//         fcmToken: token,
//         title: 'New Assignment',
//         body: `You've been assigned: "${reminder.title}"`,
//         notificationType: NotificationType.REMINDER_ASSIGNED,
//         scheduledFor: new Date(),
//         priority: 1,
//         data: {
//           reminder_id: reminder.id,
//           title: reminder.title,
//           priority: reminder.priority,
//           due_date: reminder.due_date,
//         },
//       })
//     );

//     await Promise.all(notifications);
//   }
// }

export async function updateReminderAndReschedule(reminderId: string) {
  const { data: reminder, error } = await supabaseAdmin
    .from('reminders')
    .select('*')
    .eq('id', reminderId)
    .is('deleted_at', null)
    .maybeSingle();


  if (error || !reminder) {
    console.error('[Service] Reminder not found:', error);
    return;
  }

  // Cancel existing pending notifications for this reminder
  await supabaseAdmin
    .from('notification_queue')
    .delete()
    .eq('reminder_id', reminderId)
    .eq('status', 'pending')
    .eq('notification_type', NotificationType.REMINDER_TRIGGERED);

  // update next trigger based on rrule 
  const rrule = reminder?.recurrence_rule;

    const nextTriggerAt = new Date(reminder?.next_trigger_at);
    const now = new Date();

    if (nextTriggerAt < now && rrule) {
       const nextTrigger = computeNextTriggerAt({
          dueAt: reminder.due_date,
          timezone: reminder.timezone,
          rrule: reminder.recurrence_rule,
        });

        if (!nextTrigger) {
          console.error('[Service] compute next trigger failed');
          return;
        }

        const { data: updatedReminder, error: updateError } = await supabaseAdmin
          .from('reminders')
          .update({
            next_trigger_at: nextTrigger?.toISOString(),
          })
          .eq('id', reminderId)
          .is('deleted_at', null)
          .maybeSingle();

        if (updatedReminder) {
          await scheduleReminderTrigger(updatedReminder);
        }

        if (updateError) {
          console.error('[Service] Error updating reminder:', updateError);
        }

        return updatedReminder;
    }

}

export async function getRemindersToTrigger() {
  const now = new Date().toISOString();
  
  const { data, error } = await supabaseAdmin
    .from('reminders')
    .select('*')
    .eq('status', 'pending')
    .is('deleted_at', null)
    .lte('next_trigger_at', now)
    .not('next_trigger_at', 'is', null);

  if (error) {
    console.error('[Service] Error fetching reminders to trigger:', error);
    return [];
  }

  return data;
}