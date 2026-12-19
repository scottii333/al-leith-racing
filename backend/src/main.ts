import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { setUpApp } from './app.setup.js';
import type { Env } from './config/env.js';

async function bootstrap() {
  // One JSON line per log, which CloudWatch can search; passwords and sign-in passes are masked.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({
      json: true,
      redact: ['password', 'authorization'],
    }),
  });
  setUpApp(app);
  // Lets AWS stop the old server cleanly during a release, closing database connections first.
  app.enableShutdownHooks();

  const config = app.get<ConfigService<Env, true>>(ConfigService);
  // 0.0.0.0 so the container accepts calls from API Gateway, not only from inside itself.
  await app.listen(config.get('PORT', { infer: true }), '0.0.0.0');
}
await bootstrap();
