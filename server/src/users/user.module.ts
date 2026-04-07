import { Module, forwardRef } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../db/prisma.module';
import { UserInfoController } from './user_info.controller';
import { AreaModule } from '../area/area.module';

@Module({
    imports: [AuthModule, PrismaModule, forwardRef(() => AreaModule)],
    controllers: [UserController, UserInfoController],
    providers: [UserService],
    exports: [UserService],
})
export class UserModule {}
