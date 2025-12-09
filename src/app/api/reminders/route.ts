import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { aiParseReminder } from '@/lib/aiReminder';
import { computeNextTriggerAt } from '@/lib/utils/rrule';
import axios from 'axios';
import { sendReminderCreatedNotification } from '@/lib/notification/push-service';

export async function GET(req: NextRequest) {
  const userId = req.headers.get('x-user-id');
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  let query = supabaseAdmin
    .from('reminders')
    .select('*')
    .eq('user_id', userId)
    .order('next_trigger_at', { ascending: true });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ reminders: data });
}

export async function POST(req: NextRequest) {
  const userId = req.headers.get('x-user-id');
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();

  let reminderInput: any;
  if (body.freeText) {
    reminderInput = await aiParseReminder(
      body.freeText,
      body.timezone ?? 'UTC',
    );
  } else {
    reminderInput = body;
  }

  const nextTrigger = computeNextTriggerAt({
    dueAt: reminderInput.dueAt,
    timezone: reminderInput.timezone,
    rrule: reminderInput.rrule,
  });

  if (!nextTrigger) {
    return NextResponse.json(
      { error: 'Reminder time is in the past' },
      { status: 400 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from('reminders')
    .insert({
      user_id: userId,
      title: reminderInput.title,
      description: reminderInput.description ?? null,
      due_date: reminderInput.dueAt,
      timezone: reminderInput.timezone,
      recurrence_rule: reminderInput.rrule ?? null,
      location_name: reminderInput.location?.name ?? null,
      location_lat: reminderInput.location?.latitude ?? null,
      location_lng: reminderInput.location?.longitude ?? null,
      location_radius: reminderInput.location?.radiusMeters ?? null,
      channels: reminderInput.channels ?? ['push'],
      created_by: userId,
      next_trigger_at: nextTrigger.toISOString(),
      status: 'pending',
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }

    // Send creation notification and schedule trigger
    await sendReminderCreatedNotification(data.id);

  return NextResponse.json({ reminder: data });
}
