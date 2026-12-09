import {
  BadRequestException, Body, Controller, ForbiddenException, Get, Header, Headers, HttpCode, Post,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { maxPasswordLength } from './password';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  login(@Body() body: unknown) {
    if (typeof body !== 'object' || body === null || !('email' in body) || !('password' in body)) {
      throw new BadRequestException('Informe e-mail e senha.');
    }

    const { email, password } = body;
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (
      !normalizedEmail || normalizedEmail.length > 254 ||
      typeof password !== 'string' || !password || password.length > maxPasswordLength
    ) {
      throw new BadRequestException('Informe e-mail e senha válidos.');
    }
    return this.auth.login(normalizedEmail, password);
  }

  @Get('session')
  @Header('Cache-Control', 'no-store')
  session(@Headers('authorization') authorization: string | undefined) {
    return this.auth.session(authorization);
  }

  @Get('permissions/publish')
  @Header('Cache-Control', 'no-store')
  async publicationPermission(@Headers('authorization') authorization: string | undefined) {
    const session = await this.auth.session(authorization);
    if (session.user.role !== 'publisher') {
      throw new ForbiddenException('Apenas publicadores podem publicar avisos.');
    }
    return session;
  }
}
