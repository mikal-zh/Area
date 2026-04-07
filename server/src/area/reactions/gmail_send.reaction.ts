import { AreaParameter, IReaction } from '../interfaces';
import { Injectable, Logger } from '@nestjs/common';
import { UserArea, OauthProviders } from '@prisma/client';
import { PrismaService } from '../../db/prisma.service';
import axios from 'axios';

@Injectable()
export class GmailSendReaction implements IReaction {
    name = 'gmail_send';
    description = 'Send an email using your Gmail account';
    serviceName = 'google';
    displayName = 'Send Gmail';
    parameters: AreaParameter[] = [
        { name: 'Receiver', type: 'string', required: true},
        { name: 'Subject', type: 'string', required: true},
        { name: 'Body', type: 'string', required: true},
    ]
    scope = ['https://www.googleapis.com/auth/gmail.send'];

    private readonly logger = new Logger(GmailSendReaction.name);

    constructor(private readonly prisma: PrismaService) {}

    async execute(config: Record<string, any>, userArea: UserArea): Promise<void> {
        const receiver = config.Receiver || config.receiver;
        const subject = config.Subject || config.subject;
        const body = config.Body || config.body;

        if (!receiver || !subject || !body) {
            this.logger.error('Missing email configuration:', config);
            throw new Error('Missing required email configuration: receiver, subject, and body are required');
        }

        const serviceData = await this.prisma.serviceData.findFirst({
            where: { userId: userArea.userId, provider: OauthProviders.GOOGLE },
        });

        const user = await this.prisma.user.findUnique({
            where: { id: userArea.userId },
        });

        if (!serviceData) {
            this.logger.warn(`No Google service connected for user ${userArea.userId}`);
            throw new Error('Google account not connected. Please connect your Google account first.');
        }

        if (!serviceData.scope.includes('https://www.googleapis.com/auth/gmail.send')) {
            this.logger.error(`Gmail send scope not available for user ${userArea.userId}. Scopes: ${serviceData.scope.join(', ')}`);
            throw new Error('Gmail API access not authorized. This feature requires Google app verification. Please use the "Send Mail (SMTP)" reaction instead.');
        }

        const userEmail = user?.email;
        if (!userEmail) {
            this.logger.error(`No email found for user ${userArea.userId}`);
            throw new Error('Could not retrieve your email address.');
        }

        try {
            const emailContent = [
                `From: ${userEmail}`,
                `To: ${receiver}`,
                `Subject: ${subject}`,
                '',
                body
            ].join('\n');

            const encodedEmail = Buffer.from(emailContent)
                .toString('base64')
                .replace(/\+/g, '-')
                .replace(/\//g, '_')
                .replace(/=+$/, '');

            await axios.post(
                'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
                { raw: encodedEmail },
                {
                    headers: {
                        'Authorization': `Bearer ${serviceData.accessToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            this.logger.log(`✅ Email sent from ${userEmail} to ${receiver} with subject "${subject}"`);
        } catch (error: any) {
            this.logger.error(`❌ Failed to send email via Gmail: ${error.message}`, error.response?.data || error.stack);
            throw new Error(`Failed to send email: ${error.message}`);
        }
    }
}
