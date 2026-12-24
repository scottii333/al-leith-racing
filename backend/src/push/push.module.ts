import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { PushSenderModule } from '../push-sender/push-sender.module.js';
import { PushAfterWriteInterceptor } from './push-after-write.interceptor.js';
import { PushRepository } from './push.repository.js';
import { PushService } from './push.service.js';

@Module({
  imports: [PushSenderModule],
  providers: [
    PushRepository,
    PushService,
    { provide: APP_INTERCEPTOR, useClass: PushAfterWriteInterceptor },
  ],
})
export class PushModule {}
