import { Injectable, Logger } from "@nestjs/common";
import { IAction, AreaParameter } from "../interfaces";
import { PrismaService } from "../../db/prisma.service";
import { OauthProviders, TriggerType, UserArea } from "@prisma/client";
import axios from "axios";

/**
 * Google Drive File Modified Action
 *
 * Checks if a file has been modified in the user's Google Drive.
 * Polls the Drive API to detect modified files since the last check.
 */
@Injectable()
export class DriveModifyFileAction implements IAction {
  name = "drive_modify_file";
  displayName = "Google Drive File Modified";
  description =
    "Triggers when a file is newly modified in your Google Drive in the last 2 minutes (max once every minute)";
  serviceName = "google";
  triggerType = TriggerType.CRON;
  scope = ["https://www.googleapis.com/auth/drive.readonly"];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(DriveModifyFileAction.name);

  constructor(private readonly prisma: PrismaService) {}

  async check(
    config: Record<string, any>,
    userArea: UserArea
  ): Promise<boolean> {
    const now = new Date();

    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.GOOGLE },
    });

    if (!serviceData) {
      this.logger.warn(
        `No Google service connected for user ${userArea.userId}`
      );
      return false;
    }

    if (
      !serviceData.scope.includes(
        "https://www.googleapis.com/auth/drive.readonly"
      )
    ) {
      this.logger.error(
        `Drive read scope not available for user ${userArea.userId}`
      );
      return false;
    }

    try {
      // Calculate the time window for modified files (last 2 minutes to account for delays)
      const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);
      const query = `modifiedTime > "${twoMinutesAgo.toISOString()}" and trashed = false`;

      const response = await axios.get(
        "https://www.googleapis.com/drive/v3/files",
        {
          params: {
            q: query,
            fields: "files(id,name,modifiedTime,mimeType)",
            orderBy: "modifiedTime desc",
            pageSize: 10,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const files = response.data.files || [];

      if (files.length > 0) {
        const mostRecentModifiedFileId = files[0].id;
        const lastModifiedFileId = config.lastModifiedFileId;

        // If this is the first run (no lastModifiedFileId), trigger and initialize
        if (!lastModifiedFileId) {
          this.logger.log(
            `First run - triggering for ${files.length} existing modified file(s) for user ${userArea.userId}`
          );
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastModifiedFileId: mostRecentModifiedFileId,
              },
            },
          });
          return true;
        }

        if (mostRecentModifiedFileId === lastModifiedFileId) {
          this.logger.log(
            `Most recent modified file is the same as last processed file for user ${userArea.userId}`
          );
          return false;
        }

        this.logger.log(
          `Found ${files.length} file(s) modified in the last 2 minutes in Google Drive for user ${userArea.userId}`,
        );

        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastModifiedFileId: mostRecentModifiedFileId,
            },
          },
        });

        return true;
      }

      return false;
    } catch (error) {
      this.logger.error(`Failed to check Google Drive modified files: ${error.message}`);
      if (error.response) {
        this.logger.error(
          `API Response: ${JSON.stringify(error.response.data)}`
        );
      }
      return false;
    }
  }
}
