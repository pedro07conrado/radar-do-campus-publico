import 'reflect-metadata';
import { DynamicModule, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Database } from './database';

@Module({})
class LoginModule {
  static register(db: Database): DynamicModule {
    return {
      module: LoginModule,
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: new AuthService(db) },
        {
          provide: 'DATABASE_SHUTDOWN',
          useValue: { onApplicationShutdown: () => db.end() },
        },
      ],
    };
  }
}

export function createLoginApp(db: Database) {
  return NestFactory.create(LoginModule.register(db), { abortOnError: false });
}
