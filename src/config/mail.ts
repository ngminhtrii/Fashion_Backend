import nodemailer from 'nodemailer';
import type { Attachment } from 'nodemailer/lib/mailer';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  attachments?: Attachment[];
}

export const sendEmail = async (options: EmailOptions): Promise<void> => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: options.to,
    subject: options.subject,
    html: options.html,
    attachments: options.attachments,
  });
};

export const sendOtpEmail = async (email: string, otp: string, type: 'verify' | 'reset'): Promise<void> => {
  const subject = type === 'verify' ? 'Verify Your Email - Fashion Store' : 'Reset Your Password - Fashion Store';
  const title = type === 'verify' ? 'Email Verification' : 'Password Reset';
  const message =
    type === 'verify'
      ? 'Please use the following OTP to verify your email address:'
      : 'Please use the following OTP to reset your password:';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${subject}</title>
      <style>
        body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #fff; border-radius: 8px; padding: 40px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 30px; }
        .header h1 { color: #333; font-size: 24px; }
        .otp-box { background: #f8f8f8; border: 2px dashed #ddd; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }
        .otp-code { font-size: 36px; font-weight: bold; color: #e91e63; letter-spacing: 8px; }
        .expiry { color: #666; font-size: 14px; margin-top: 10px; }
        .footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Fashion Store</h1>
          <h2>${title}</h2>
        </div>
        <p>${message}</p>
        <div class="otp-box">
          <div class="otp-code">${otp}</div>
          <div class="expiry">This OTP expires in 15 minutes</div>
        </div>
        <p>If you did not request this, please ignore this email.</p>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} Fashion Store. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({ to: email, subject, html });
};

export default transporter;
