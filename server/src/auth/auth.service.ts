import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { LoginUserDto } from "../users/dto/login-user.dto";
import { PrismaService } from "../db/prisma.service";
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        private jwtService: JwtService,
        private prisma: PrismaService,
    ) {}

    async signIn(loginUserDto: LoginUserDto): Promise<{ accessToken: string }> {
        const user = await this.prisma.user.findUnique({
            where: { email: loginUserDto.email },
            include: { oauth: true },
        });

        if (!user) {
            throw new UnauthorizedException("User doesn't exist");
        }

        if (!user.password) {
            throw new UnauthorizedException("User doesn't have a password");
        }

        const isPasswordValid = await bcrypt.compare(loginUserDto.password, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException("Invalid credentials");
        }

        const payload = { id: user.id, email: user.email };
        const accessToken = this.jwtService.sign(payload);
        return { accessToken };
    }

    async createTokenForOAuthUser(user: any): Promise<string> {
        const payload = { id: user.id, email: user.email };
        return this.jwtService.signAsync(payload);
    }

}
