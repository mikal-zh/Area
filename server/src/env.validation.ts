import { plainToInstance } from 'class-transformer'
import { IsNumber, IsString, IsOptional, IsBoolean, validateSync } from 'class-validator'

class EnvironmentVariables {
    @IsNumber()
    @IsOptional()
    PORT?: number;

    @IsString()
    VITE_BACKEND_ADDRESS: string;

    @IsString()
    VITE_FRONTEND_URL: string;

    @IsString()
    TWILIO_ID: string;

    @IsString()
    TWILIO_AUTH: string;

    @IsString()
    TWILIO_NUMBER: string;

    @IsString()
    SERVER_HOST: string;

    @IsString()
    DATABASE_URL: string;

    @IsString()
    JWT_SECRET: string;

    @IsString()
    STATE: string;

    @IsString()
    GOOGLE_ID: string;

    @IsString()
    GOOGLE_SECRET: string;

    @IsString()
    GITHUB_ID: string;

    @IsString()
    GITHUB_SECRET: string;

    @IsString()
    REDDIT_ID: string;

    @IsString()
    REDDIT_SECRET: string;

    @IsString()
    TWITCH_ID: string;

    @IsString()
    TWITCH_SECRET: string;

    @IsString()
    DISCORD_ID: string;

    @IsString()
    DISCORD_SECRET: string;

    @IsString()
    SMTP_HOST: string;

    @IsNumber()
    SMTP_PORT: number;

    @IsString()
    SMTP_USER: string;

    @IsString()
    SMTP_PASS: string;

    @IsString()
    @IsOptional()
    MAIL_FROM_NAME?: string;

    @IsString()
    @IsOptional()
    MAIL_FROM_ADDRESS?: string;

    @IsString()
    WEATHER_API_KEY: string;
}

export function validate(config: Record<string, unknown>) {
    const validatedConfig = plainToInstance(EnvironmentVariables, config, {
        enableImplicitConversion: true,
    });
    const errors = validateSync(validatedConfig, {
        skipMissingProperties: false,
    });

    if (errors.length > 0) {
        throw new Error(errors.toString());
    }
    return validatedConfig;
}
