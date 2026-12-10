import nodemailer from 'nodemailer';
import type { BloodRequestRecord } from '../../shared/types.ts';
import { formatShortDate } from '../../shared/types.ts';
import { env } from '../config/env.ts';

function isSmtpConfigured(): boolean {
  return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
}

export async function sendAdminRequestNotification(
  requestRecord: BloodRequestRecord,
  recipientEmail?: string
): Promise<{ sent: boolean; reason?: string }> {
  const toEmail = recipientEmail || env.adminNotifyEmail || env.adminEmail;
  if (!isSmtpConfigured() || !toEmail) {
    return {
      sent: false,
      reason: 'SMTP not configured; alert delivered in real time to admin dashboard',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });

    const subject = `[${requestRecord.urgency.toUpperCase()}] ${requestRecord.bloodGroup} Blood Needed — ${requestRecord.area}, ${requestRecord.district}`;
    const textBody = [
      'New Blood Request Received on UyirBlood',
      '---------------------------------------',
      `Urgency: ${requestRecord.urgency}`,
      `Blood Group: ${requestRecord.bloodGroup} (${requestRecord.units} unit(s))`,
      `Receiver: ${requestRecord.receiverName}`,
      `Mobile: ${requestRecord.mobile}`,
      `Hospital: ${requestRecord.hospital}`,
      `Location: ${requestRecord.area}, ${requestRecord.district}`,
      `Required By: ${formatShortDate(requestRecord.requiredDate)}`,
      requestRecord.note ? `Note: ${requestRecord.note}` : '',
      '',
      `Open Admin Panel: ${env.appUrl}/admin/requests`,
    ]
      .filter(Boolean)
      .join('\n');

    await transporter.sendMail({
      from: env.smtpFrom || env.smtpUser,
      to: toEmail,
      subject,
      text: textBody,
    });

    return { sent: true };
  } catch (err) {
    console.warn('[Mailer] Email delivery failed:', err instanceof Error ? err.message : err);
    return { sent: false, reason: 'SMTP delivery error' };
  }
}
