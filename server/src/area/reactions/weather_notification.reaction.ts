import { AreaParameter, IReaction } from '../interfaces';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserArea } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class WeatherNotificationReaction implements IReaction {
    private readonly logger = new Logger(WeatherNotificationReaction.name);
    name = 'weather_notification';
    description = 'Get current weather information for a city';
    serviceName = 'weather';
    displayName = 'Weather Notification';
    parameters: AreaParameter[] = [
        { name: 'City', type: 'string', required: true },
        { name: 'Message Template', type: 'string', required: false }
    ];
    scope = [];

    constructor(private readonly configService: ConfigService) {}

    async execute(config: Record<string, any>, userArea: UserArea): Promise<void> {
        try {
            const city = config.City || config.city;
            const messageTemplate = config['Message Template'] || config.messageTemplate;

            if (!city) {
                throw new Error('Missing required parameter: City');
            }

            const weatherData = await this.getWeatherData(city);
            const message = this.formatWeatherMessage(weatherData, messageTemplate);

            this.logger.log(`Weather notification for ${city}: ${message}`);

        } catch (error) {
            this.logger.error(`Failed to get weather for ${config.city}:`, error.message);
            throw error;
        }
    }

    private async getWeatherData(city: string): Promise<any> {
        const apiKey = this.configService.get('WEATHER_API_KEY') || 'demo_key';
        const url = `https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${encodeURIComponent(city)}/today?unitGroup=metric&key=${apiKey}&contentType=json`;

        const response = await axios.get(url);
        return response.data;
    }

    private formatWeatherMessage(weatherData: any, template?: string): string {
        const currentDay = weatherData.days[0];
        const temp = Math.round(currentDay.temp);
        const description = currentDay.conditions;
        const city = weatherData.resolvedAddress.split(',')[0];
        const humidity = currentDay.humidity;
        const windSpeed = currentDay.windspeed || 0;

        if (template) {
            return template
                .replace('{city}', city)
                .replace('{temp}', temp.toString())
                .replace('{description}', description)
                .replace('{humidity}', humidity.toString())
                .replace('{wind}', windSpeed.toString());
        }
        return `Weather in ${city}: ${temp}°C, ${description}. Humidity: ${humidity}%, Wind: ${windSpeed} m/s`;
    }
}