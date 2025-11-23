import { NextRequest, NextResponse } from 'next/server';
import { dequeueBatch } from '@/lib/notifications/notificationQueue';
import { processNotificationJob } from '@/lib/notifications/router';

export const dynamic = 'force-dynamic';

export async function POST(_req: NextRequest) {
  const jobs = await dequeueBatch(50);
  await Promise.all(jobs.map((job) => processNotificationJob(job)));
  return NextResponse.json({ processed: jobs.length });
}
