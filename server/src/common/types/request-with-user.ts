import { Request } from 'express';
import { JwtPayload } from 'src/auth/jwt-payload.interface';

export interface RequestWithUser extends Request {
  user: JwtPayload & { id: number; email: string };
}
