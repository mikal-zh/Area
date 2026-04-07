import { AreaParameter, IAction } from '../interfaces';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType } from '@prisma/client';

@Injectable()
export class CheckTimerHoursAction implements IAction {
    name = 'check_timer_hours';
    description = 'Triggers every X hours';
    serviceName = 'timer';
    displayName = 'Timer (Hours)';
    parameters: AreaParameter[] = [
        { name: 'Interval in hours', type: 'string', required: true},
    ]
    scope = [];
    triggerType = TriggerType.CRON;

    constructor(private readonly prisma: PrismaService) {}

    async check(config: any, userArea: any): Promise<boolean> {
        const intervalHours = parseInt(config['Interval in hours'] || config.intervalHours || '0');

        if (intervalHours <= 0) {
            console.error('Invalid interval hours:', config);
            return false;
        }

        const now = new Date();
        const last = config.lastRun ? new Date(config.lastRun) : new Date(0);
        const diffHours = (now.getTime() - last.getTime()) / 1000 / 60 / 60;

        if (diffHours >= intervalHours) {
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
