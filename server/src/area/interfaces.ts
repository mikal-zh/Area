import { TriggerType, UserArea } from "@prisma/client";

export type ParamType = 'string' | 'number' | 'boolean' | 'enum' | 'date';

export interface AreaParameter {
  name: string;
  type: ParamType;
  required?: boolean;
  default?: any;
  options?: any[];
}

export interface IAction {
  name: string;
  description: string;
  serviceName: string;
  displayName: string;
  parameters: AreaParameter[];
  scope: string[];
  triggerType: TriggerType;
  check(config: any, userArea: UserArea,  payload?: any): Promise<boolean>;
}

export interface IReaction {
  name: string;
  description: string;
  serviceName: string;
  displayName: string;
  parameters: AreaParameter[];
  scope: string[];
  execute(config: any, userArea: UserArea): Promise<void>;
}
