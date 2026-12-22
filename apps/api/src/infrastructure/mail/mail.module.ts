import { Global, Module } from '@nestjs/common';
import { EMAIL_PORT } from './email.port';
import { NodemailerEmailAdapter } from './nodemailer-email.adapter';

@Global()
@Module({
  providers: [
    {
      provide: EMAIL_PORT,
      useClass: NodemailerEmailAdapter,
    },
  ],
  exports: [EMAIL_PORT],
})
export class MailModule {}
