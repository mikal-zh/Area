import { Injectable, Logger } from "@nestjs/common";
import { IReaction, AreaParameter } from "../interfaces";
import axios from "axios";

@Injectable()
export class DiscordPingUserReaction implements IReaction {
  readonly name = "discord_ping_user";
  readonly displayName = "Send Discord Message with Ping";
  readonly description = "Sends a message to a Discord channel and pings a specific user.";
  readonly serviceName = "discord";
  readonly scope = [];
  readonly logger = new Logger(DiscordPingUserReaction.name);

  readonly parameters: AreaParameter[] = [
    { name: "webhookUrl", type: "string", required: true },
    { name: "userId", type: "string", required: true },
    { name: "content", type: "string", required: true },
  ];

  async execute(config: Record<string, any>): Promise<void> {
    const { webhookUrl, userId, content } = config;

    if (!webhookUrl || !userId || !content) {
      this.logger.warn(
        "Missing required parameters for Discord ping user reaction"
      );
      return;
    }

    const messageWithPing = `<@${userId}> ${content}`;

    try {
      await axios.post(
        webhookUrl,
        {
          content: messageWithPing,
        },
        { headers: { "Content-Type": "application/json" } }
      );

      this.logger.log(`✅ Sent message to Discord with ping: "${messageWithPing}"`);
    } catch (error) {
      this.logger.error(
        `❌ Failed to send Discord message with ping: ${error.message}`,
        error.stack
      );
    }
  }
}
