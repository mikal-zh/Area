import { AreaParameter, IAction } from '../interfaces';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType } from '@prisma/client';

@Injectable()
export class CheckTimerAction implements IAction {
  name = 'check_timer';
  description = 'Triggers every X minutes';
  serviceName = 'timer';
  displayName = 'Timer';
  parameters: AreaParameter[] = [
    { name: 'Interval in minute', type: 'string', required: true},
  ]
  scope = [];
  triggerType = TriggerType.CRON;

  constructor(private readonly prisma: PrismaService) {}

  async check(config: any, userArea: any): Promise<boolean> {
    const intervalMinutes = parseInt(config['Interval in minute'] || config.intervalMinutes || '0');

    if (intervalMinutes <= 0) {
      console.error('Invalid interval minutes:', config);
      return false;
    }

    const now = new Date();
    const last = config.lastRun ? new Date(config.lastRun) : new Date(0);
    const diffMinutes = (now.getTime() - last.getTime()) / 1000 / 60;

    if (diffMinutes >= intervalMinutes) {
      const updatedConfig = {
        ...config,
        lastRun: now.toISOString(),
      };

      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: { actionConfig: updatedConfig },
      });

      return true;
    }
    return false;
  }
}
