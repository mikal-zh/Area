import { ApiProperty } from '@nestjs/swagger';
import { AreaParameterDto } from '../../dto/area-parameter.dto';

export class ReactionDto {
  @ApiProperty({ description: 'Reaction name' })
  name: string;

  @ApiProperty({ description: 'Display name of the reaction' })
  displayName: string;

  @ApiProperty({ description: 'Reaction description' })
  description: string;

  @ApiProperty({ description: 'Service this reaction belongs to' })
  serviceName: string | undefined;

  @ApiProperty({ description: 'Scope of the reaction', type: [String] })
  scope: string[];

  @ApiProperty({ description: 'Dynamic parameters for this reaction', type: [AreaParameterDto] })
  parameters: AreaParameterDto[];
}
