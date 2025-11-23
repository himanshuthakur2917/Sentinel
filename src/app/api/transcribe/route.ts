import { NextResponse } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const reqForm = await req.formData();
    const file = reqForm.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OpenAI API key not configured on server' }, { status: 501 });
    }

    // We'll POST a multipart/form-data request directly to OpenAI's transcription endpoint
    // using the server-side Fetch API. This avoids SDK multipart encoding issues when
    // passing a raw Buffer.
    const arrayBuffer = await file.arrayBuffer();
    const blob = new Blob([arrayBuffer], { type: (file as any).type || 'audio/webm' });
    const openaiForm = new FormData();
    // Append the File/Blob with a filename so OpenAI can parse it correctly
    // @ts-ignore
    openaiForm.append('file', blob, (file as any).name || 'upload.webm');
    openaiForm.append('model', 'whisper-1');

    const openaiResp = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: openaiForm as any,
    });

    if (!openaiResp.ok) {
      const errText = await openaiResp.text().catch(() => 'no body');
      throw new Error(`OpenAI transcription failed: ${openaiResp.status} ${openaiResp.statusText} - ${errText}`);
    }

    const oJson = await openaiResp.json();
    const text = oJson.text || oJson.transcription || '';
    return NextResponse.json({ text });
  } catch (err: any) {
    console.error('transcribe route error', err);
    return NextResponse.json({ error: err?.message || String(err) }, { status: 500 });
  }
}
