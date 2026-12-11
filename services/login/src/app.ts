import 'reflect-metadata';
import { DynamicModule, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Database } from './database';
import { Ldap } from './ldap';

@Module({})
class LoginModule {
  static register(db: Database, ldap: Ldap): DynamicModule {
    return {
      module: LoginModule,
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: new AuthService(db, ldap) },
        {
          provide: 'DATABASE_SHUTDOWN',
          useValue: { onApplicationShutdown: () => db.end() },
        },
      ],
    };
  }
}

export function createLoginApp(db: Database, ldap: Ldap) {
  return NestFactory.create(LoginModule.register(db, ldap), { abortOnError: false });
}
