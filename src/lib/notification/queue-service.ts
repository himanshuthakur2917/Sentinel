import { NotificationType } from "@/types/notification";
import { supabaseAdmin } from "../supabase/admin";
import { updateReminderAndReschedule } from "./push-service";

export async function addToNotificationQueue(params: {
  reminderId?: string;
  userId: string;
  organizationId?: string;
  fcmToken: string;
  title: string;
  body: string;
  notificationType: NotificationType;
  scheduledFor: Date;
  priority?: number;
  data?: Record<string, any>;
}) {
  const { data, error } = await supabaseAdmin
    .from('notification_queue')
    .insert({
      reminder_id: params.reminderId,
      user_id: params.userId,
      organization_id: params.organizationId,
      fcm_token: params.fcmToken,
      title: params.title,
      body: params.body,
      notification_type: params.notificationType,
      scheduled_for: params.scheduledFor.toISOString(),
      priority: params.priority ?? 1,
      data: params.data,
      status: 'pending',
    })
    .select()
    .single();

  if (error) {
    console.error('[Queue] Error adding notification:', error);
    throw error;
  }

  console.log('[Queue] Added notification:', data.id);
  return data;
}

export async function getPendingNotifications(limit: number = 50) {
  const now = new Date().toISOString();
  
  const { data, error } = await supabaseAdmin
    .from('notification_queue')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_for', now)
    .order('priority', { ascending: true })
    .order('scheduled_for', { ascending: true })
    .limit(limit);

  if (error) {
    console.error('[Queue] Error fetching pending notifications:', error);
    throw error;
  }

  // Filter out those that have exceeded max retries
  return data.filter(n => n.retry_count < n.max_retries);
}

export async function updateNotificationQueue(reminderIds: string[]) {
  const { data, error } = await supabaseAdmin
    .from('reminders')
    .select("*")
    .in('id', reminderIds)
    .eq('is_Active',true)

  const reminders = data?.map((reminder) => updateReminderAndReschedule(reminder.id));

  if (reminders?.length === 0) {
    console.error('[Queue] No active reminder found for:', reminderIds);
    return;
  }

  if (error) {
    console.error('[Queue] Error updating notification:', error);
    throw error;
  }

  console.log('[Queue] Updated notification:', reminders);
  return reminders;
}