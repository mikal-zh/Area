import { Injectable, Logger } from '@nestjs/common';
import { IAction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType } from '@prisma/client';
import axios from 'axios';

/**
 * Gmail New Email Action
 *
 * Checks if a new email has been received in the user's Gmail inbox.
 * Only triggers for emails received within the last 1 minute.
 */
@Injectable()
export class GmailNewEmailAction implements IAction {
  name = 'gmail_new_email';
  displayName = 'New Email Received';
  description = 'Triggers when a new email is received in your Gmail inbox';
  serviceName = 'google';
  triggerType = TriggerType.CRON;
  scope = ['https://www.googleapis.com/auth/gmail.readonly'];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(GmailNewEmailAction.name);
  private readonly INTERVAL_MINUTES = 1;

  constructor(private readonly prisma: PrismaService) {}

  async check(_: Record<string, any>, userArea: any): Promise<boolean> {
    const now = new Date();
    const config = userArea.actionConfig || {};
    const lastRun = config.lastRun ? new Date(config.lastRun) : new Date(0);
    const diffMinutes = (now.getTime() - lastRun.getTime()) / 1000 / 60;
    
    if (diffMinutes < this.INTERVAL_MINUTES) {
      return false;
    }

    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.GOOGLE },
    });

    if (!serviceData) {
      this.logger.warn(`No Google service connected for user ${userArea.userId}`);
      return false;
    }

    if (!serviceData.scope.includes('https://www.googleapis.com/auth/gmail.readonly')) {
      this.logger.error(`Gmail read scope not available for user ${userArea.userId}`);
      return false;
    }

    try {
      // Get the list of messages in INBOX, sorted by newest first
      const response = await axios.get(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages',
        {
          params: {
            maxResults: 1,
            labelIds: 'INBOX',
            q: 'is:unread', // Only check unread emails
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const messages = response.data.messages;
      if (!messages || messages.length === 0) {
        return false;
      }

      const latestMessageId = messages[0].id;

      // Check if this is a new message
      if (latestMessageId === config.lastMessageId) {
        return false;
      }

      // Get the full message details
      const messageResponse = await axios.get(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${latestMessageId}`,
        {
          params: { format: 'metadata', metadataHeaders: ['From', 'Subject', 'Date'] },
          headers: { Authorization: `Bearer ${serviceData.accessToken}` },
        }
      );

      const messageData = messageResponse.data;
      const internalDate = new Date(parseInt(messageData.internalDate));
      const diffMessageMinutes = (now.getTime() - internalDate.getTime()) / 1000 / 60;

      // Only trigger for emails received within the last minute
      if (diffMessageMinutes > 1) {
        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastMessageId: latestMessageId,
              lastRun: now.toISOString(),
            },
          },
        });
        return false;
      }

      // Extract headers
      const headers = messageData.payload?.headers || [];
      const fromHeader = headers.find((h: any) => h.name === 'From')?.value || 'Unknown';
      const subjectHeader = headers.find((h: any) => h.name === 'Subject')?.value || '(No Subject)';
      const dateHeader = headers.find((h: any) => h.name === 'Date')?.value || '';

      this.logger.log(`New email detected from ${fromHeader}: ${subjectHeader}`);

      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          actionConfig: {
            lastMessageId: latestMessageId,
            lastEmailFrom: fromHeader,
            lastEmailSubject: subjectHeader,
            lastEmailDate: dateHeader,
            lastEmailSnippet: messageData.snippet,
            lastRun: now.toISOString(),
          },
        },
      });

      return true;
    } catch (error: any) {
      this.logger.error(`Failed to check Gmail: ${error.message}`, error.response?.data);
      return false;
    }
  }
}
