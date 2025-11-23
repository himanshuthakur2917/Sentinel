import { NextResponse } from 'next/server';
import { aiParseReminder } from '@/lib/aiReminder';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const text = body.text;
    const timezone = body.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'Missing text' }, { status: 400 });
    }

    const parsed = await aiParseReminder(text, timezone);

    return NextResponse.json({ reminder: parsed });
  } catch (err: any) {
    console.error('extract route error', err);
    return NextResponse.json({ error: err?.message || String(err) }, { status: 500 });
  }
}
