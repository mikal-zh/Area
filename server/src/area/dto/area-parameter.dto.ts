import { ApiProperty } from '@nestjs/swagger';
import type { ParamType } from '../interfaces';

export class AreaParameterDto {
  @ApiProperty({ description: 'Parameter name' })
  name: string;

  @ApiProperty({ description: 'Parameter type', enum: ['string', 'number', 'boolean', 'date'] })
  type: ParamType;

  @ApiProperty({ description: 'Whether the parameter is required', required: false })
  required?: boolean;

  @ApiProperty({ description: 'Default value', required: false })
  default?: any;

  @ApiProperty({ description: 'Options for enum types', required: false, type: [String] })
  options?: any[];
}
