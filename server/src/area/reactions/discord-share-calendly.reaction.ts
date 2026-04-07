import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { DiscordSendMessageReaction } from './discord_send_message.reaction';

@Injectable()
export class DiscordShareCalendlyReaction implements IReaction {
  name = 'discord_share_calendly';
  displayName = 'Share Calendly Event on Discord';
  description = 'Sends a message on Discord when a new Calendly event is booked';
  serviceName = 'discord';
  scope = [];
  parameters: AreaParameter[] = [
    { name: 'webhookUrl', type: 'string', required: true },
    { name: 'content', type: 'string', required: false },
  ];

  private readonly logger = new Logger(DiscordShareCalendlyReaction.name);
  private readonly discordReaction = new DiscordSendMessageReaction();

  async execute(config: Record<string, any>, userArea: any): Promise<void> {
    const { webhookUrl, content } = config;

    if (!webhookUrl) {
      this.logger.error('Missing webhookUrl in reaction config');
      throw new Error('Discord webhookUrl is required');
    }

    const event = userArea.actionConfig;

    let message = content;
    if (!message && event && event.lastEventName) {
      message = `📅 **New Calendly Event Booked!**
      **${event.lastEventName}**
      Starts at: ${new Date(event.lastEventStart).toLocaleString()}`;
    } else if (!message) {
      message = '📅 New Calendly event was booked!';
    }

    await this.discordReaction.execute({
      webhookUrl,
      content: message,
    });
  }
}
