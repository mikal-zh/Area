import { ApiProperty } from '@nestjs/swagger';
import { ActionDto } from '../../actions/dto/action.dto';
import { ReactionDto } from '../../reactions/dto/reaction.dto';

export class ServiceDto {
  @ApiProperty({ description: "Service Id" })
  id: number;

  @ApiProperty({ description: 'Service name' })
  name: string;

  @ApiProperty({ description: 'URL to service icon from Amazon S3', required: false })
  icon?: string;

  @ApiProperty({ description: 'Hex color code for the service (e.g., #FFFFFF)', required: false })
  color?: string;

  @ApiProperty({ description: 'Whether this service requires OAuth authentication', required: false, default: true })
  requiresOAuth?: boolean;

  @ApiProperty({ description: 'Actions provided by the service', type: [ActionDto] })
  action: ActionDto[];

  @ApiProperty({ description: 'Reactions provided by the service', type: [ReactionDto] })
  reaction: ReactionDto[];
}
