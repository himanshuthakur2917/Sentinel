import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { enqueueNotification } from '@/lib/notifications/notificationQueue';

export const dynamic = 'force-dynamic';

export async function POST(_req: NextRequest) {
  const now = new Date().toISOString();

  const { data: due, error } = await supabaseAdmin
    .from('reminders')
    .select('*')
    .eq('status', 'pending')
    .lte('next_trigger_at', now)
    .limit(200);

  if (error || !due || due.length === 0) {
    return NextResponse.json({ processed: 0 });
  }

  await Promise.all(
    due.map((rem: any) =>
      enqueueNotification({
        reminderId: rem.id,
        userId: rem.user_id,
        channels: rem.channels,
        triggerAt: rem.next_trigger_at,
      }),
    ),
  );

  return NextResponse.json({ processed: due.length });
}
