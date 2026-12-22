import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { tap } from 'rxjs';
import { PushService } from './push.service.js';

const WRITES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Any saved change may have written a notification, so after it the push service looks for new ones.
@Injectable()
export class PushAfterWriteInterceptor implements NestInterceptor {
  constructor(private readonly push: PushService) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest<{ method: string }>();
    return next.handle().pipe(
      tap(() => {
        if (WRITES.has(request.method)) void this.push.flush();
      }),
    );
  }
}
