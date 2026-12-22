import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { NoPushSender, PushSender } from './push-sender.js';
import { SnsPushSender } from './sns-push-sender.js';

export const pushSenderFor = (
  applicationArn: string | undefined,
): PushSender =>
  applicationArn ? new SnsPushSender(applicationArn) : new NoPushSender();

// Nothing uses this yet; the next step imports the module and injects PushSender.
@Module({
  providers: [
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
