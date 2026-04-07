import { Injectable, Logger } from "@nestjs/common";
import { IReaction, AreaParameter } from "../interfaces";
import axios from "axios";

@Injectable()
export class DiscordSendMessageReaction implements IReaction {
  readonly name = "discord_send_message";
  readonly displayName = "Send Discord Message";
  readonly description = "Sends a message to a specified Discord channel.";
  readonly serviceName = "discord";
  readonly scope = [];
  readonly logger = new Logger(DiscordSendMessageReaction.name);

  readonly parameters: AreaParameter[] = [
    { name: "webhookUrl", type: "string", required: true },
    { name: "content", type: "string", required: true },
  ];

  async execute(config: Record<string, any>): Promise<void> {
    const { webhookUrl, content } = config;

    if (!webhookUrl || !content) {
      this.logger.warn(
        "Missing required parameters for Discord message reaction"
      );
      return;
    }

    try {
      await axios.post(
        webhookUrl,
        {
          content,
        },
        { headers: { "Content-Type": "application/json" } }
      );

      this.logger.log(`✅ Sent message to Discord: "${content}"`);
    } catch (error) {
      this.logger.error(
        `❌ Failed to send Discord message: ${error.message}`,
        error.stack
      );
    }
  }
}
