import { Redis } from '@upstash/redis';
import { supabaseAdmin } from '@/lib/supabase/admin';

export type Channel = 'email' | 'whatsapp' | 'push';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const QUEUE_KEY = 'notification-jobs';

export interface NotificationJobPayload {
  reminderId: string;
  userId: string;
  channels: Channel[];
  triggerAt: string; // ISO
}

export async function enqueueNotification(job: NotificationJobPayload) {
  await redis.lpush(QUEUE_KEY, JSON.stringify(job));

  await supabaseAdmin.from('notification_jobs').insert({
    reminder_id: job.reminderId,
    user_id: job.userId,
    run_at: job.triggerAt,
    payload: job,
  });
}

export async function dequeueBatch(max = 50): Promise<NotificationJobPayload[]> {
  const jobs: NotificationJobPayload[] = [];
  for (let i = 0; i < max; i++) {
    const raw = await redis.rpop<string | null>(QUEUE_KEY);
    if (!raw) break;
    jobs.push(JSON.parse(raw));
  }
  return jobs;
}
