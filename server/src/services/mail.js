import nodemailer from 'nodemailer';

const requiredMailSettings = ['SMTP_HOST', 'SMTP_FROM'];

export function isMailConfigured() {
  const port = Number(process.env.SMTP_PORT);
  return requiredMailSettings.every(name => Boolean(process.env[name]))
    && Number.isInteger(port) && port > 0 && port < 65536
    && (!process.env.SMTP_USER || Boolean(process.env.SMTP_PASS));
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  if (!isMailConfigured()) throw new Error('Email delivery is not configured.');
  const port = Number(process.env.SMTP_PORT);
  const secure = process.env.SMTP_SECURE === '1' || port === 465;
  const auth = process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    requireTLS: !secure,
    auth,
    tls: { minVersion: 'TLSv1.2' },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  const safeName = String(name || 'NexusWork user').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to,
      subject: 'Reset your NexusWork password',
      text: `Hello ${name || 'there'},\n\nUse this link to choose a new NexusWork password. It expires in 30 minutes and can only be used once:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this message.`,
      html: `<p>Hello ${safeName},</p><p>Use the link below to choose a new NexusWork password. It expires in 30 minutes and can only be used once.</p><p><a href="${resetUrl}">Reset your password</a></p><p>If you did not request this, you can ignore this message.</p>`,
    });
  } finally { transporter.close(); }
}
