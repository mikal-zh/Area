import { AreaParameter, IAction } from '../interfaces';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType } from '@prisma/client';
import axios from 'axios';

/**
 * Weather Action Service
 *
 * Uses Visual Crossing Weather API (Free tier: 1000 requests/day)
 * Get a free API key from: https://www.visualcrossing.com/weather-api
 * Set WEATHER_API_KEY in your .env file
 *
 * Example usage:
 * - City: "Paris" or "Paris,France"
 * - Condition: "temperature > 25" (triggers when temp above 25°C)
 * - Condition: "rain" (triggers when it's raining)
 * - Condition: "humidity > 80" (triggers when humidity above 80%)
 */
@Injectable()
export class CheckWeatherAction implements IAction {
    private readonly logger = new Logger(CheckWeatherAction.name);
    name = 'check_weather';
    description = 'Triggers when weather conditions match specified criteria';
    serviceName = 'weather';
    displayName = 'Weather Check';
    parameters: AreaParameter[] = [
        { name: 'City', type: 'string', required: true },
        { name: 'Condition', type: 'string', required: true },
        { name: 'Check Interval (minutes)', type: 'string', required: false }
    ];
    scope = [];
    triggerType = TriggerType.CRON;

    constructor(
        private readonly prisma: PrismaService,
        private readonly configService: ConfigService
    ) {}

    async check(config: any, userArea: any): Promise<boolean> {
        const city = config.city || config.City;
        const condition = config.condition || config.Condition;
        const checkInterval = config.checkInterval || config['Check Interval (minutes)'];

        if (!city || !condition) {
            this.logger.error(`Missing required parameters: city=${city}, condition=${condition}`);
            return false;
        }

        const now = new Date();
        const intervalMinutes = checkInterval || 30;
        const last = config.lastRun ? new Date(config.lastRun) : new Date(0);
        const diffMinutes = (now.getTime() - last.getTime()) / 1000 / 60;

        if (diffMinutes < intervalMinutes) {
            return false;
        }

        try {
            const updatedConfig = {
                ...config,
                lastRun: now.toISOString(),
            };

            await this.prisma.userArea.update({
                where: { id: userArea.id },
                data: { actionConfig: updatedConfig },
            });

            const weatherData = await this.getWeatherData(city);

            const conditionMet = this.evaluateWeatherCondition(weatherData, condition);
            if (conditionMet) {
                this.logger.log(`Weather condition "${condition}" met for ${city}`);
                return true;
            }

            return false;
        } catch (error) {
            this.logger.error(`Failed to check weather for ${city}:`, error.message);
            return false;
        }
    }

    private async getWeatherData(city: string): Promise<any> {
        const apiKey = this.configService.get('WEATHER_API_KEY') || 'demo_key';

        const url = `https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${encodeURIComponent(city)}/today?unitGroup=metric&key=${apiKey}&contentType=json`;

        const response = await axios.get(url);
        return response.data;
    }

    private evaluateWeatherCondition(weatherData: any, condition: string): boolean {
        const currentDay = weatherData.days[0];
        const temp = currentDay.temp;
        const description = currentDay.conditions.toLowerCase();
        const humidity = currentDay.humidity;
        const windSpeed = currentDay.windspeed || 0;
        const precipProb = currentDay.precipprob || 0;

        condition = condition.toLowerCase().trim();

        if (condition.includes('temperature') || condition.includes('temp')) {
            if (condition.includes('>')) {
                const threshold = parseFloat(condition.split('>')[1]);
                return temp > threshold;
            }
            if (condition.includes('<')) {
                const threshold = parseFloat(condition.split('<')[1]);
                return temp < threshold;
            }
            if (condition.includes('=')) {
                const threshold = parseFloat(condition.split('=')[1]);
                return Math.abs(temp - threshold) < 1;
            }
        }

        if (condition.includes('rain')) {
            return description.includes('rain') || precipProb > 50;
        }
        if (condition.includes('snow')) {
            return description.includes('snow');
        }
        if (condition.includes('cloud')) {
            return description.includes('cloud') || description.includes('overcast');
        }
        if (condition.includes('clear')) {
            return description.includes('clear') || description.includes('sunny');
        }
        if (condition.includes('storm')) {
            return description.includes('storm') || description.includes('thunder');
        }

        if (condition.includes('humidity')) {
            if (condition.includes('>')) {
                const threshold = parseFloat(condition.split('>')[1]);
                return humidity > threshold;
            }
            if (condition.includes('<')) {
                const threshold = parseFloat(condition.split('<')[1]);
                return humidity < threshold;
            }
        }

        if (condition.includes('wind')) {
            if (condition.includes('>')) {
                const threshold = parseFloat(condition.split('>')[1]);
                return windSpeed > threshold;
            }
            if (condition.includes('<')) {
                const threshold = parseFloat(condition.split('<')[1]);
                return windSpeed < threshold;
            }
        }

        return description.includes(condition);
    }
}