import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsUrl, Matches } from 'class-validator';

export class UpdateServiceDto {
    @ApiProperty({ description: 'Service name', required: false, example: 'Discord' })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({
        description: 'URL to service icon from Amazon S3',
        required: false,
        example: 'https://s3.amazonaws.com/bucket/discord-icon.png'
    })
    @IsOptional()
    @IsUrl()
    icon?: string;

    @ApiProperty({
        description: 'Hex color code for the service (e.g., #FFFFFF)',
        required: false,
        example: '#5865F2'
    })
    @IsOptional()
    @IsString()
    @Matches(/^#[0-9A-Fa-f]{6}$/, {
        message: 'Color must be a valid hex color code (e.g., #FFFFFF)'
    })
    color?: string;
}