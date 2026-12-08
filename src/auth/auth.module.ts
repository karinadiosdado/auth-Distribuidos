import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { NatsModule } from '../transports/nats.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { envs } from '../config/index.js';

@Module({
  imports: [
    NatsModule,
    PrismaModule,
    JwtModule.register({
      global: true,
      secret: envs.jwtSecret,
      signOptions: { expiresIn: '2h' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}