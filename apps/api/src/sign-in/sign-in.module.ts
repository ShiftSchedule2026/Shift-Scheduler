import { type CountHit, countHit } from '@app/db';
import { type DynamicModule, Module } from '@nestjs/common';
import { envSchema, readEnv } from '../env.js';
import { clientIpReader } from '../http/client-ip.js';
import type { JsonLogger } from '../logging/logger.js';
import { WEB_ORIGINS } from './origin.guard.js';
import { CLIENT_IP } from './sign-in.controller.js';
import { SignIn } from './sign-in.js';

type Env = Readonly<Record<string, string | undefined>>;

interface Options {
  origins: readonly string[];
  logger: JsonLogger;
  countHit?: CountHit | undefined;
}

const settings = envSchema.pick({ DATABASE_AUTH_URL: true, BETTER_AUTH_SECRET: true });

/** What the sign-in controller needs. Its settings are read when it is first called. */
@Module({})
export class SignInModule {
  static with(env: Env, { origins, logger, ...options }: Options): DynamicModule {
    const signIn = new SignIn(() => {
      const { DATABASE_AUTH_URL: authUrl, BETTER_AUTH_SECRET: secret } = readEnv(settings, env);
      const [webOrigin = ''] = origins;
      return { authUrl, secret, webOrigin, logger, countHit: options.countHit ?? countHit };
    });
    const providers = [
      { provide: SignIn, useValue: signIn },
      { provide: WEB_ORIGINS, useValue: origins },
      { provide: CLIENT_IP, useValue: clientIpReader(env) },
    ];
    return { module: SignInModule, global: true, providers, exports: providers };
  }
}
