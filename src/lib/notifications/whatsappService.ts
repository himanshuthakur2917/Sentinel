import twilio from 'twilio';

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID!,
  process.env.TWILIO_AUTH_TOKEN!,
);

const FROM_WHATSAPP = 'whatsapp:+14155238886'; // Twilio sandbox or your WhatsApp number

export async function sendWhatsApp(toNumber: string, body: string) {
  await client.messages.create({
    from: FROM_WHATSAPP,
    to: `whatsapp:${toNumber}`,
    body,
  });
}
