import { IsEmail, IsString, MinLength, IsOptional, IsEnum, IsJSON, isBoolean, IsBoolean, IsInt, IsArray, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { OauthProviders } from '@prisma/client';
import { Type } from 'class-transformer';

export class ServiceDataDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  serviceId: number;

  @ApiProperty({ enum: OauthProviders, description: 'OAuth provider name for this service connection' })
  provider: OauthProviders;
}

export class OauthDataDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ enum: OauthProviders, description: 'OAuth provider name' })
  name: OauthProviders;
}

export class UserDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty({ type: [OauthDataDto], description: 'Connected OAuth providers (only id and name)' })
  oauth: OauthDataDto[];

  @ApiProperty({ type: [ServiceDataDto], description: 'Connected services (only id and name)' })
  service: ServiceDataDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class CreateUserDto {
    @ApiProperty({
        description: 'User email address',
        example: 'user@example.com',
        format: 'email'
    })
    @IsEmail()
    email: string;

    @ApiProperty({
        description: 'User password (required for LOGIN auth type and minimum 8 characters)',
        example: 'MySecurePassword123!',
        minLength: 8,
        required: false // false because oauth user doesn't need password (stand for that right now will be modified in future ?)
    })
    @IsString()
    @MinLength(8)
    @IsOptional()
    password?: string;
}

export class UserResponseDto {
    @ApiProperty({
        description: 'User unique identifier',
        example: 1
    })
    id: number;

    @ApiProperty({
        description: 'User email address',
        example: 'user@example.com'
    })
    email: string;
}

export class LoginResponseDto {
    @ApiProperty({
        description: 'Success message',
        example: 'Login successful'
    })
    message: string;
}

export class MessageResponseDto {
    @ApiProperty({
        description: 'Response message',
        example: 'Operation successful'
    })
    message: string;
}

export class ReactionConfigDto {
  @ApiProperty({
    example: 1,
    description: 'ID of the Reaction'
  })
  @IsInt()
  reactionId: number;

  @ApiProperty({
    example: { email: 'user@example.com', subject: 'New Issue' },
    description: 'Configuration parameters for this reaction',
    required: false
  })
  @IsOptional()
  reactionConfig?: Record<string, any>;
}

export class CreateUserAreaDto {
  @ApiProperty({
    example: 'My First Automation',
    description: 'Name of the automation area'
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'Send me emails when new GitHub issues are created',
    description: 'Description of what this automation does',
    required: false
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: 1,
    description: 'ID of the Action'
  })
  @IsInt()
  actionId: number;

  @ApiProperty({
    example: { owner: 'myusername', repo: 'myrepo' },
    description: 'Configuration parameters for the action',
    required: false
  })
  @IsOptional()
  actionConfig?: Record<string, any>;

  @ApiProperty({
    type: [ReactionConfigDto],
    example: [
      { reactionId: 1, reactionConfig: { email: 'user@example.com', subject: 'New Issue' } },
      { reactionId: 2, reactionConfig: { channel: 'general', message: 'New issue created!' } }
    ],
    description: 'Array of reactions with their configurations. Multiple reactions will be executed in order when the action triggers.'
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReactionConfigDto)
  reactions: ReactionConfigDto[];
}

export class UpdateUserAreaDto {
  @ApiProperty({
    example: 'Updated Automation Name',
    description: 'Name of the automation area',
    required: false
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: 'Updated description',
    description: 'Description of what this automation does',
    required: false
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: true,
    description: 'Whether this automation is active',
    required: false
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({
    example: { owner: 'newusername', repo: 'newrepo' },
    description: 'Updated configuration for the action',
    required: false
  })
  @IsOptional()
  actionConfig?: Record<string, any>;
}

export class UserAreaReactionResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  reactionId: number;

  @ApiProperty({ example: { email: 'user@example.com' } })
  reactionConfig: Record<string, any>;

  @ApiProperty({ example: 0 })
  order: number;

  @ApiProperty({ description: 'Reaction details' })
  reaction: any;
}

export class UserAreaResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'My First Automation' })
  name: string;

  @ApiProperty({ example: 'Send me emails when new GitHub issues are created' })
  description: string | null;

  @ApiProperty({ example: 1 })
  actionId: number;

  @ApiProperty({ description: 'Action details' })
  action: any;

  @ApiProperty({ example: 1 })
  userId: number;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({ example: { owner: 'myusername', repo: 'myrepo' } })
  actionConfig: Record<string, any>;

  @ApiProperty({ type: [UserAreaReactionResponseDto], description: 'List of reactions attached to this area' })
  reactions: UserAreaReactionResponseDto[];

  @ApiProperty({ example: null })
  lastTriggered: Date | null;

  @ApiProperty({ example: 5 })
  triggerCount: number;

  @ApiProperty({ example: '2025-01-15T10:30:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-01-15T11:00:00Z' })
  updatedAt: Date;

  @ApiProperty({ example: null })
  errorLog: string | null;
}
