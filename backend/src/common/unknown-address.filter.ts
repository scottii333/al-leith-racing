import { type ArgumentsHost, Catch, NotFoundException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

// Nest answers an unknown address with "Cannot GET /the/address"; repeating what a caller typed helps nobody, so it says only "Not Found".
// Our own "not found" answers (a horse, an update) keep their words.
@Catch(NotFoundException)
export class UnknownAddressFilter extends BaseExceptionFilter {
  override catch(exception: NotFoundException, host: ArgumentsHost) {
    const { method, originalUrl } = host
      .switchToHttp()
      .getRequest<{ method: string; originalUrl: string }>();
    const isUnknown = exception.message === `Cannot ${method} ${originalUrl}`;
    super.catch(isUnknown ? new NotFoundException() : exception, host);
  }
}
