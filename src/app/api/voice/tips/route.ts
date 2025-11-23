import { NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const TipsSchema = z.object({
  tips: z.array(z.string()).min(3).max(8),
});

export async function GET() {
  // Temporary fix: always return static tips array due to SDK incompatibility
  return NextResponse.json({
    tips: [
      'Mention specific times and dates, like “tomorrow at 9am” or “next Monday at noon”.',
      'Say how often it repeats, for example “every weekday” or “on the first of every month”.',
      'Include people if needed, like “remind Sarah to send the report”.',
      'Add a place if it matters, such as “when I arrive at the office” or “near the grocery store”.',
    ],
  });
}