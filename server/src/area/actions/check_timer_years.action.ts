import { AreaParameter, IAction } from '../interfaces';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType } from '@prisma/client';

@Injectable()
export class CheckTimerYearsAction implements IAction {
    name = 'check_timer_years';
    description = 'Triggers every X years';
    serviceName = 'timer';
    displayName = 'Timer (Years)';
    parameters: AreaParameter[] = [
        { name: 'Interval in years', type: 'string', required: true},
    ]
    scope = [];
    triggerType = TriggerType.CRON;

    constructor(private readonly prisma: PrismaService) {}

    async check(config: any, userArea: any): Promise<boolean> {
        const intervalYears = parseInt(config['Interval in years'] || config.intervalYears || '0');

        if (intervalYears <= 0) {
            console.error('Invalid interval years:', config);
            return false;
        }

        const now = new Date();
        const last = config.lastRun ? new Date(config.lastRun) : new Date(0);

        const diffYears = (now.getTime() - last.getTime()) / 1000 / 60 / 60 / 24 / 365;

        if (diffYears >= intervalYears) {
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
