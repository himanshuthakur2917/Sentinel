import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY!);
const FROM_EMAIL = 'Reminders <no-reply@sentinel.app>'; // adjust to your domain

export async function sendEmail(to: string, subject: string, text: string) {
  await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject,
    text,
  });
}
