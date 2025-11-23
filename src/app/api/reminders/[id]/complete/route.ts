import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(
  _req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> },
) {
  // Next's context.params can be a Promise in some type definitions — handle both cases.
  const params = (await (context.params as Promise<{ id: string }> | { id: string }));
  const id = params?.id;

  if (!id) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  await supabaseAdmin
    .from('reminders')
    .update({ status: 'completed', next_trigger_at: null })
    .eq('id', id);

  return NextResponse.json({ ok: true });
}
