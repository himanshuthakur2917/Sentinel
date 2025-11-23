import { supabaseAdmin } from '@/lib/supabase/admin';
import { computeNextTriggerAt } from '@/lib/utils/rrule';
import { sendEmail } from './emailService';
import { sendWhatsApp } from './whatsappService';
import { sendWebPushToUser } from './pushService';
import type { NotificationJobPayload } from './notificationQueue';

export async function processNotificationJob(job: NotificationJobPayload) {
  const { data: reminder, error } = await supabaseAdmin
    .from('reminders')
    .select('*')
    .eq('id', job.reminderId)
    .single();

  if (error || !reminder || reminder.status !== 'pending') return;

  const { data: prefs } = await supabaseAdmin
    .from('notification_preferences')
    .select('*')
    .eq('user_id', job.userId)
    .maybeSingle();

  const title: string = reminder.title;
  const body: string = reminder.description ?? 'Reminder';

  const tasks: Promise<unknown>[] = [];

  if (job.channels.includes('email') && prefs?.email_enabled && prefs.email) {
    tasks.push(sendEmail(prefs.email, title, body));
  }

  if (
    job.channels.includes('whatsapp') &&
    prefs?.whatsapp_enabled &&
    prefs.whatsapp_number
  ) {
    tasks.push(sendWhatsApp(prefs.whatsapp_number, `${title}\n${body}`));
  }

  if (job.channels.includes('push') && prefs?.push_enabled) {
    tasks.push(sendWebPushToUser(job.userId, { title, body }));
  }

  await Promise.allSettled(tasks);

  const now = new Date().toISOString();

  const next = computeNextTriggerAt({
    dueAt: reminder.due_date ?? now,
    timezone: reminder.timezone ?? 'UTC',
    rrule: reminder.recurrence_rule,
    fromDate: new Date(now),
  });

  await supabaseAdmin
    .from('reminders')
    .update({
      last_triggered_at: now,
      next_trigger_at: next?.toISOString() ?? null,
      status: next ? 'pending' : 'completed',
    })
    .eq('id', reminder.id);

  await supabaseAdmin
    .from('notification_jobs')
    .update({ status: 'sent', updated_at: now })
    .eq('reminder_id', reminder.id)
    .eq('run_at', job.triggerAt);
}
