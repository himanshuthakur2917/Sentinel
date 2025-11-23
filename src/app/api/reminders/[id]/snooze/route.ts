import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { enqueueNotification } from '@/lib/notifications/notificationQueue';

export async function POST(
  req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> },
) {
  const params = await (context.params as Promise<{ id: string }> | { id: string });
  const id = params?.id;

  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  const { minutes } = await req.json();
  const snoozeMs = (minutes ?? 5) * 60 * 1000;
  const next = new Date(Date.now() + snoozeMs).toISOString();

  const { data, error } = await supabaseAdmin
    .from('reminders')
    .update({ next_trigger_at: next, status: 'pending' })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }

  await enqueueNotification({
    reminderId: data.id,
    userId: data.user_id,
    channels: data.channels,
    triggerAt: next,
  });

  return NextResponse.json({ ok: true });
}
