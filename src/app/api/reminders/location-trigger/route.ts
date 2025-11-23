import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { enqueueNotification } from '@/lib/notifications/notificationQueue';

export async function POST(req: NextRequest) {
  const { reminderIds } = await req.json();

  const { data, error } = await supabaseAdmin
    .from('reminders')
    .select('*')
    .in('id', reminderIds ?? []);

  if (error || !data) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }

  await Promise.all(
    data.map((rem: any) =>
      enqueueNotification({
        reminderId: rem.id,
        userId: rem.user_id,
        channels: rem.channels,
        triggerAt: new Date().toISOString(),
      }),
    ),
  );

  return NextResponse.json({ ok: true, count: data.length });
}
