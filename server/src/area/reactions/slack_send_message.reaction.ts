import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class SlackSendMessageReaction implements IReaction {
    name = 'slack_send_message';
    displayName = 'Send Slack Message';
    description = 'Sends a message to a specific Slack channel';
    serviceName = 'slack';
    scope = ['chat:write'];
    parameters: AreaParameter[] = [
        { name: 'channelId', type: 'string', required: true },
        { name: 'content', type: 'string', required: true },
    ];

    private readonly logger = new Logger(SlackSendMessageReaction.name);

    constructor(private readonly prisma: PrismaService) {}

    async execute(config: Record<string, any>, userArea: any): Promise<void> {
        const { channelId, content } = config;

        const serviceData = await this.prisma.serviceData.findFirst({
            where: { userId: userArea.userId, provider: OauthProviders.SLACK },
        });

        if (!serviceData) {
            throw new Error('Slack account not connected');
        }

        try {
            await axios.post(
                'https://slack.com/api/chat.postMessage',
                {
                    channel: channelId,
                    text: content,
                },
                {
                    headers: {
                        Authorization: `Bearer ${serviceData.accessToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );
            this.logger.log(`✅ Slack message sent to ${channelId}`);
        } catch (error) {
            this.logger.error(`❌ Slack Error: ${error.response?.data?.error || error.message}`);
            throw new Error(`Failed to send Slack message: ${error.message}`);
        }
    }
}
