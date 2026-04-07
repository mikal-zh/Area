import { AreaParameter, IReaction } from '../interfaces';
import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { UserArea } from '@prisma/client';

@Injectable()
export class SendEmailReaction implements IReaction {
  name = 'send_email';
  description = 'Send an email notification';
  serviceName = 'mailer';
  displayName = 'Mailer';
  parameters: AreaParameter[] = [
    { name: 'Receiver', type: 'string', required: true},
    { name: 'Subject', type: 'string', required: true},
    { name: 'Body', type: 'string', required: true},
  ]
  scope = [];

  constructor(private readonly mailerService: MailerService) {}

  async execute(config: Record<string, any>, _: UserArea): Promise<void> {
    const receiver = config.Receiver || config.receiver;
    const subject = config.Subject || config.subject;
    const body = config.Body || config.body;

    if (!receiver || !subject || !body) {
      console.error('Missing email configuration:', config);
      throw new Error('Missing required email configuration: receiver, subject, and body are required');
    }

    await this.mailerService.sendMail({
      to: receiver,
      subject: subject,
      text: body,
    });

    console.log(`Email sent to ${receiver} with subject "${subject}"`);
  }
}
