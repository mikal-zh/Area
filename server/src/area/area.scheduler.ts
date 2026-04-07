import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AreaService } from './area.service';

@Injectable()
export class AreaScheduler {
  private readonly logger = new Logger(AreaScheduler.name);
  private isProcessing = false; // Lock to prevent concurrent executions

  constructor(private readonly area_service: AreaService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handle_cron() {
    // Skip if already processing
    if (this.isProcessing) {
      this.logger.debug('Already processing, skipping this run...');
      return;
    }

    try {
      this.isProcessing = true;
      this.logger.debug('Running scheduled area processing...');
      await this.area_service.process_all_cron_user_areas();
    } finally {
      this.isProcessing = false;
    }
  }
}
