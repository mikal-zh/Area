import { Injectable, Logger } from '@nestjs/common';
import { IReaction } from '../interfaces';
import axios from 'axios';
import { DiscordSendMessageReaction } from './discord_send_message.reaction';

@Injectable()
export class DiscordShareStravaReaction implements IReaction {
  name = 'discord_share_strava';
  displayName = 'Share Strava Activity on Discord';
  description = 'Sends a message on Discord when a new Strava activity is detected';
  serviceName = 'discord';
  scope = [];
  parameters = [];

  private readonly logger = new Logger(DiscordShareStravaReaction.name);

  private readonly discordReaction = new DiscordSendMessageReaction();

  async execute(_: Record<string, any>, userArea: any): Promise<void> {
    const activity = userArea.actionConfig;
    if (!activity || !activity.lastActivityName) {
      this.logger.warn('No Strava activity found in actionConfig.');
      return;
    }

    const message = `🏁 **New Strava Activity!**
**${activity.lastActivityName}**
Type: ${activity.lastActivityType}
Distance: ${(activity.lastActivityDistance / 1000).toFixed(2)} km
Duration: ${(activity.lastActivityDuration / 60).toFixed(1)} min
${new Date(activity.lastActivityStart).toLocaleString()}
[View on Strava](${activity.lastActivityUrl})`;

    await this.discordReaction.execute({
      webhookUrl: process.env.DISCORD_WEBHOOK_URL,
      content: message,
    });
  }
}
