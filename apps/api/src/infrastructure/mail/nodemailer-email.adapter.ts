import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { AppConfigService } from '../../config/config.module';
import type { EmailPort, SendEmailPayload } from './email.port';

@Injectable()
export class NodemailerEmailAdapter implements EmailPort {
  private readonly logger = new Logger(NodemailerEmailAdapter.name);
  private readonly transporter: Transporter;

  constructor(private readonly config: AppConfigService) {
    const user = this.config.get('SMTP_USER');
    const pass = this.config.get('SMTP_PASS');

    this.transporter = nodemailer.createTransport({
      host: this.config.get('SMTP_HOST'),
      port: this.config.get('SMTP_PORT'),
      secure: this.config.get('SMTP_SECURE'),
      ...(user && pass ? { auth: { user, pass } } : {}),
    });
  }

  async send(payload: SendEmailPayload): Promise<void> {
    const fromName = this.config.get('MAIL_FROM_NAME');
    const fromAddress = this.config.get('MAIL_FROM_ADDRESS');

    try {
      await this.transporter.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });
    } catch (error) {
      this.logger.error(
        { err: error, subject: payload.subject },
        'Failed to deliver email via SMTP',
      );
      throw error;
    }
  }
}
