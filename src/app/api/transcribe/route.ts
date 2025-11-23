import { NextResponse } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OpenAI API key not configured on server' }, { status: 501 });
    }

    const client = new OpenAI({ apiKey });

    // Read file into buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // The OpenAI node SDK expects a stream or file; we can pass a Blob-like object
    // Use the audio transcription endpoint (model 'whisper-1')
    // Note: depending on SDK version this may differ; we attempt the common method.
    const resp = await client.audio.transcriptions.create({ file: buffer as any, model: 'gpt-4o-transcribe' as any });

    // Fallback parsing
    const text = (resp as any)?.text || (resp as any)?.transcription || '';

    return NextResponse.json({ text });
  } catch (err: any) {
    console.error('transcribe route error', err);
    return NextResponse.json({ error: err?.message || String(err) }, { status: 500 });
  }
}
