import { generateObject } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const reminderSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  dueAt: z.string().describe('ISO 8601 datetime in user timezone'),
  timezone: z.string().optional(),
  rrule: z.string().nullable().optional(),
  location: z
    .object({
      name: z.string(),
      latitude: z.number(),
      longitude: z.number(),
      radiusMeters: z.number().default(500),
    })
    .nullable()
    .optional(),
  channels: z.array(z.enum(['email', 'whatsapp', 'push'])).default(['push']),
});

export type ParsedReminder = z.infer<typeof reminderSchema>;

export async function aiParseReminder(
  userInput: string,
  userTimezone: string,
): Promise<ParsedReminder> {
  // Try the latest ai SDK pattern for object generation
  try {
    const { object } = await generateObject({
      model: openai.chat('gpt-4o'),
      schema: reminderSchema,
      prompt: `You are a reminder parser. Convert the user's request into strict JSON.\nUser timezone: ${userTimezone}\nUser request: """${userInput}"""\nIf recurrence is mentioned, output an RFC 5545 RRULE string in 'rrule'. If location is mentioned (like "when I reach office"), fill the location object; otherwise set it to null.`,
    });
    return { ...object, timezone: object.timezone || userTimezone };
  } catch (err) {
    // Fallback: static reminder object
    return {
      title: userInput.slice(0, 80),
      description: '',
      dueAt: new Date().toISOString(),
      timezone: userTimezone,
      rrule: null,
      location: null,
      channels: ['push'],
    };
  }
}