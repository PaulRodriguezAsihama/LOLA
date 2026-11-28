import {BindingScope, injectable} from '@loopback/core';
import {OAuth2Client} from 'google-auth-library';
import {createTransport} from 'nodemailer';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

@injectable({scope: BindingScope.SINGLETON})
export class EmailService {
  private readonly smtp = createTransport({
    host: process.env.SMTP_HOST ?? 'localhost',
    port: Number(process.env.SMTP_PORT ?? 1025),
    secure: false,
  });

  async publish(email: EmailMessage): Promise<void> {
    const from = process.env.SENDER_EMAIL ?? 'noreply@cattle.local';
    const transport = process.env.MAIL_TRANSPORT ?? 'smtp';
    if (transport === 'smtp') {
      await this.smtp.sendMail({...email, from});
      return;
    }
    if (transport !== 'gmail') {
      throw new Error('Invalid MAIL_TRANSPORT');
    }

    const {GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, SENDER_EMAIL} = process.env;
    if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN || !SENDER_EMAIL) {
      throw new Error('Gmail transport configuration is incomplete');
    }
    const client = new OAuth2Client(GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET);
    client.setCredentials({refresh_token: GMAIL_REFRESH_TOKEN});
    const mime = createTransport({streamTransport: true, buffer: true, newline: 'windows'});
    const {message} = await mime.sendMail({...email, from: SENDER_EMAIL});
    await client.request({
      url: 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      method: 'POST',
      data: {raw: (message as Buffer).toString('base64url')},
    });
  }
}
