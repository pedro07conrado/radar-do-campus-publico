import 'reflect-metadata';
import { DynamicModule, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Database, initializeDatabase, openDatabase } from './database';

@Module({})
class LoginModule {
  static register(db: Database): DynamicModule {
    return {
      module: LoginModule,
      providers: [{
        provide: 'DATABASE_SHUTDOWN',
        useValue: { onApplicationShutdown: () => db.end() },
      }],
    };
  }
}

async function main(): Promise<void> {
  const port = Number(process.env.LOGIN_PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('LOGIN_PORT deve ser uma porta entre 1 e 65535.');
  }

  const db = openDatabase();
  try {
    await initializeDatabase(db);
    const app = await NestFactory.create(LoginModule.register(db), { abortOnError: false });
    app.enableShutdownHooks();
    await app.listen(port);
  } catch (error) {
    await db.end();
    throw error;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Falha ao iniciar o serviço de login.');
  process.exitCode = 1;
});
