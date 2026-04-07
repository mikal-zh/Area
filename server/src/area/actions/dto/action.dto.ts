import { ApiProperty } from '@nestjs/swagger';
import { AreaParameterDto } from '../../dto/area-parameter.dto';

export class ActionDto {
  @ApiProperty({ description: 'Action name' })
  name: string;

  @ApiProperty({ description: 'Display name of the action' })
  displayName: string;

  @ApiProperty({ description: 'Action description' })
  description: string;

  @ApiProperty({ description: 'Service this action belongs to' })
  serviceName: string | undefined;

  @ApiProperty({ description: 'Scope of the action', type: [String] })
  scope: string[];

  @ApiProperty({ description: 'Dynamic parameters for this action', type: [AreaParameterDto] })
  parameters: AreaParameterDto[];
}
