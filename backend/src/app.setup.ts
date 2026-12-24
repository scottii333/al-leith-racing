import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { readForwardedHeader } from './common/client-address.js';
import { noStore } from './common/no-store.js';
import { requireOriginSecret } from './common/origin-secret.js';
import type { Env } from './config/env.js';

export const JSON_BODY_LIMIT = '100kb';

// Shared by the real server and the tests, so the tests check the same headers, CORS and docs page.
export function setUpApp(app: NestExpressApplication) {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  // Nest's own security headers (the Helmet 8 defaults): first, so every answer carries them (OWASP API8).
  app.useSecurityHeaders();
  app.use(noStore);

  // Before anything reads a body or runs a feature, so a call that skipped the gateway costs almost nothing.
  const originSecret = config.get('ORIGIN_SECRET', { infer: true });
  if (originSecret) app.use(requireOriginSecret(originSecret));

  // Written down so the limit is a rule, not a hidden default: the biggest real body (a race day, two win reports) is far under it (OWASP API4).
  app.useBodyParser('json', { limit: JSON_BODY_LIMIT });

  // Behind AWS the visitor's address comes from the forwarded header; trusting more hops than exist would let anyone fake it.
  const proxies = config.get('TRUSTED_PROXIES', { infer: true }) ?? 0;
  app.getHttpAdapter().getInstance().set('trust proxy', proxies);
  if (proxies === 1) app.use(readForwardedHeader);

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
