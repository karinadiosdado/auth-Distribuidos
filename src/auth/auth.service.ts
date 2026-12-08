import { Inject, Injectable } from '@nestjs/common';
import { RegisterUserDto } from './dto/register.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { LoginUserDto } from './dto/login.dto.js';

import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from './interfaces/jwt-payload.interface.js';
import { envs } from '../config/envs.js';
import { NATS_SERVICE } from '../config/service.js';

@Injectable()
export class AuthService {

  constructor(
    private prisma: PrismaService,
    private readonly jwtService: JwtService,
    @Inject(NATS_SERVICE) private readonly client: ClientProxy,
  ) { }

    async signJWT(payload: JwtPayload){
      return this.jwtService.sign(payload)
    }

  private sanitizeUser(user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    address?: string | null;
    birthDate?: Date | null;
  }) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? null,
      address: user.address ?? null,
      birthDate: user.birthDate ?? null,
    };
  }
    
  async registerUser(registerUserDto: RegisterUserDto) {

    const { email, name, password, phone, address, birthDate } = registerUserDto;
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: email },

      });
      if (user) {
        throw new RpcException({
          status: 400,
          message: 'user already exists'
        });
      }
      const newUser = await this.prisma.user.create({
        data: {
          email: email,
          password: bcrypt.hashSync(password, 10),
          name: name,
          phone: phone ?? null,
          address: address ?? null,
          birthDate: birthDate ? new Date(birthDate) : null,
        }
      });
      const info = this.sanitizeUser(newUser);
      this.client.emit('mail.welcome', {
        email: newUser.email,
        name: newUser.name,
      });
      return {
        user: info,
        token: await this.signJWT(info),
      };
    } catch (error) {
      this.handleRpcError(error);
    }
  }

  async loginUser(loginUserDto: LoginUserDto) {

    const { email, password, } = loginUserDto;
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: email },

      });
      if (!user) {
        throw new RpcException({
          status: 400,
          message: 'invalid credencials'
        });
      }

      const isPasswordValid = bcrypt.compareSync(password, user.password)
      if (!isPasswordValid) {
        throw new RpcException({
          status: 400,
          message: 'invalid credencials'
        });
      }

      const info = this.sanitizeUser(user);

      return {
        user: info,
        token: await this.signJWT(info),
      }

    } catch (error) {
      this.handleRpcError(error);
    }
  }

  async getProfile(userId: string) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });
      if (!user) {
        throw new RpcException({
          status: 404,
          message: 'User not found',
        });
      }
      return {
        ...this.sanitizeUser(user),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    } catch (error) {
      this.handleRpcError(error);
    }
  }

  private handleRpcError(error: unknown): never {
    if (error instanceof RpcException) {
      throw error;
    }
    throw new RpcException({
      status: 400,
      message: error instanceof Error ? error.message : String(error),
    });
  }
async verifyToken(token: string) {
  try {
    const { iat, exp, ...user } = this.jwtService.verify<JwtPayload & { iat: number; exp: number }>(token, {
      secret: envs.jwtSecret,
    });

    return {
      user: user,
      token: await this.signJWT(user),
    };
  } catch (error) {
    throw new RpcException({
      status: 401,
      message: 'Invalid token',
    });
  }
}
}