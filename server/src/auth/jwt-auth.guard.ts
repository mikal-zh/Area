import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(
        private configService: ConfigService,
        private jwtService: JwtService
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();

        let accessToken = request.cookies ? request.cookies["access-token"] : undefined;

        if (!accessToken) {
            const authHeader = request.headers['authorization'];
            if (authHeader && authHeader.startsWith('Bearer ')) {
                accessToken = authHeader.substring(7);
            }
        }

        if (!accessToken) {
            throw new UnauthorizedException('Unauthorized');
        }

        try {
            const secret = this.configService.get<string>('JWT_SECRET') || "superSecretToken";
            const validToken = this.jwtService.verify(accessToken, { secret });

            request.authenticated = validToken.email;
            request.user = validToken;
            return true;
        } catch(err) {
            throw new UnauthorizedException('Invalid token');
        }
    }
}
