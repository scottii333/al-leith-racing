import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Env } from './config/env.js';

// Shared by the real server and the tests, so the tests check the same headers, CORS and docs page.
export function setUpApp(app: INestApplication) {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  // Nest's own security headers (the Helmet 8 defaults): first, so every answer carries them (OWASP API8).
  app.useSecurityHeaders();

  // The phone app needs no CORS; only the websites listed in CORS_ORIGINS may call from a browser.
  const origins = config.get('CORS_ORIGINS', { infer: true });
  if (origins.length > 0) app.enableCors({ origin: origins });

  // The list of every address (OpenAPI, API9) is for developers only, so production never serves it.
  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    const document = new DocumentBuilder()
      .setTitle('Al Leith Racing API')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, () =>
      SwaggerModule.createDocument(app, document),
    );
  }
}
