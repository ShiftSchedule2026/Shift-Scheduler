import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  type ChoosePasswordResponse,
  type CodeNeededResponse,
  type EmailCodeRequest,
  type NewPasswordRequest,
  type PasswordResetRequest,
  type SignedInResponse,
  type SignedOutResponse,
  type SignInRequest,
  type SignInResponse,
  type SignUpRequest,
  choosePasswordResponseSchema,
  codeNeededResponseSchema,
  emailCodeRequestSchema,
  newPasswordRequestSchema,
  passwordResetRequestSchema,
  signedInResponseSchema,
  signedOutResponseSchema,
  signInRequestSchema,
  signInResponseSchema,
  signUpRequestSchema,
} from '@app/contracts';
import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Endpoint } from '../http/endpoint.js';
import { RateLimit } from '../rate-limit/rate-limit.js';
import { OriginGuard } from './origin.guard.js';
import { type Answer, type Call, SignIn } from './sign-in.js';

export const CLIENT_IP = Symbol('CLIENT_IP');

/** Signing up, signing in, resetting a password and signing out (R0-09), and emailed codes (R0-10). */
@Controller('auth')
@UseGuards(OriginGuard)
@RateLimit('auth')
export class SignInController {
  constructor(
    @Inject(SignIn) private readonly signIns: SignIn,
    @Inject(CLIENT_IP) private readonly clientIp: (req: IncomingMessage) => string,
  ) {}

  @Post('sign-up')
  @HttpCode(200)
  @Endpoint({ body: signUpRequestSchema, response: codeNeededResponseSchema })
  async signUp(
    @Body() body: SignUpRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<CodeNeededResponse> {
    return send(req, res, await this.signIns.signUp(body, this.call(req)));
  }

  @Post('sign-up/code')
  @HttpCode(200)
  @Endpoint({ body: emailCodeRequestSchema, response: signedInResponseSchema })
  async confirmSignUp(
    @Body() { code }: EmailCodeRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<SignedInResponse> {
    return send(req, res, await this.signIns.confirmSignUp(code, this.call(req)));
  }

  @Post('sign-in')
  @HttpCode(200)
  @Endpoint({ body: signInRequestSchema, response: signInResponseSchema })
  async signIn(
    @Body() body: SignInRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<SignInResponse> {
    return send(req, res, await this.signIns.signIn(body, this.call(req)));
  }

  @Post('sign-in/code')
  @HttpCode(200)
  @Endpoint({ body: emailCodeRequestSchema, response: signedInResponseSchema })
  async confirmSignIn(
    @Body() { code }: EmailCodeRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<SignedInResponse> {
    return send(req, res, await this.signIns.confirmSignIn(code, this.call(req)));
  }

  /** "Send a new code", on every page that waits for one. */
  @Post('code')
  @HttpCode(200)
  @Endpoint({ response: codeNeededResponseSchema })
  async sendNewCode(
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<CodeNeededResponse> {
    return send(req, res, await this.signIns.sendNewCode(this.call(req)));
  }

  @Post('password-reset')
  @HttpCode(200)
  @Endpoint({ body: passwordResetRequestSchema, response: codeNeededResponseSchema })
  async requestReset(
    @Body() { email }: PasswordResetRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<CodeNeededResponse> {
    return send(req, res, await this.signIns.requestReset(email, this.call(req)));
  }

  @Post('password-reset/code')
  @HttpCode(200)
  @Endpoint({ body: emailCodeRequestSchema, response: choosePasswordResponseSchema })
  async useResetCode(
    @Body() { code }: EmailCodeRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<ChoosePasswordResponse> {
    return send(req, res, await this.signIns.useResetCode(code, this.call(req)));
  }

  @Post('password-reset/password')
  @HttpCode(200)
  @Endpoint({ body: newPasswordRequestSchema, response: signedInResponseSchema })
  async choosePassword(
    @Body() body: NewPasswordRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<SignedInResponse> {
    return send(req, res, await this.signIns.choosePassword(body, this.call(req)));
  }

  @Post('sign-out')
  @HttpCode(200)
  @RateLimit('default')
  @Endpoint({ response: signedOutResponseSchema })
  async signOut(
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<SignedOutResponse> {
    return send(req, res, await this.signIns.signOut(this.call(req)));
  }

  /** Asked on every visit, so it is limited as any other call: an office can share one address. */
  @Get('session')
  @RateLimit('default')
  @Endpoint({ response: signedInResponseSchema })
  async session(
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<SignedInResponse> {
    return send(req, res, await this.signIns.session(this.call(req)));
  }

  private call(req: IncomingMessage): Call {
    const { cookie, authorization, 'user-agent': userAgent } = req.headers;
    const headers = new Headers();
    if (cookie !== undefined) headers.set('cookie', cookie);
    if (authorization !== undefined) headers.set('authorization', authorization);
    return { headers, ipAddress: this.clientIp(req), userAgent: userAgent?.slice(0, 500) ?? null };
  }
}

/** Passes on the cookies. The token goes only to a client that is not a web page. */
function send<Body>(
  req: IncomingMessage,
  res: ServerResponse,
  { body, headers }: Answer<Body>,
): Body {
  const cookies = headers.getSetCookie();
  if (cookies.length > 0) res.setHeader('Set-Cookie', cookies);
  const token = headers.get('set-auth-token');
  if (token !== null && req.method === 'POST' && req.headers.origin === undefined) {
    res.setHeader('set-auth-token', token);
  }
  return body;
}
