import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { computeNextTriggerAt } from '@/lib/utils/rrule';
import { enqueueNotification } from '@/lib/notifications/notificationQueue';

export async function GET(
  _req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> },
) {
  const params = await (context.params as Promise<{ id: string }> | { id: string });
  const id = params?.id;

  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('reminders')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json({ reminder: data });
}

export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> },
) {
  const params = await (context.params as Promise<{ id: string }> | { id: string });
  const id = params?.id;

  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  const patch = await req.json();

  let nextTriggerAt: string | undefined;

  if (patch.due_date || patch.recurrence_rule || patch.timezone) {
    const { data: existing } = await supabaseAdmin
      .from('reminders')
      .select('*')
      .eq('id', id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const next = computeNextTriggerAt({
      dueAt: patch.due_date ?? existing.due_date,
      timezone: patch.timezone ?? existing.timezone ?? 'UTC',
      rrule: patch.recurrence_rule ?? existing.recurrence_rule,
    });

    if (next) {
      nextTriggerAt = next.toISOString();
    }
  }

  const { data, error } = await supabaseAdmin
    .from('reminders')
    .update({
      ...patch,
      ...(nextTriggerAt && { next_trigger_at: nextTriggerAt }),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }

  if (nextTriggerAt) {
    await enqueueNotification({
      reminderId: data.id,
      userId: data.user_id,
      channels: data.channels,
      triggerAt: nextTriggerAt,
    });
  }

  return NextResponse.json({ reminder: data });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> },
) {
  const params = await (context.params as Promise<{ id: string }> | { id: string });
  const id = params?.id;

  if (!id) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  await supabaseAdmin.from('reminders').delete().eq('id', id);
  return NextResponse.json({ ok: true });
}
