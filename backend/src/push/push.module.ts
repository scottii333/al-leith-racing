import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { NoPushSender, PushSender } from './push-sender.js';
import { PushAfterWriteInterceptor } from './push-after-write.interceptor.js';
import { PushRepository } from './push.repository.js';
import { PushService } from './push.service.js';
import { SnsPushSender } from './sns-push-sender.js';

export const pushSenderFor = (
  applicationArn: string | undefined,
): PushSender =>
  applicationArn ? new SnsPushSender(applicationArn) : new NoPushSender();

@Module({
  providers: [
    PushRepository,
    PushService,
    { provide: APP_INTERCEPTOR, useClass: PushAfterWriteInterceptor },
    {
      provide: PushSender,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        pushSenderFor(config.get('PUSH_APNS_APPLICATION_ARN', { infer: true })),
    },
  ],
  exports: [PushSender],
})
export class PushModule {}
