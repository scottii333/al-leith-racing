import { BadRequestException, ConflictException } from '@nestjs/common';

// The app decides by `errorCode`, never by the words (content-api.md, section 9).
export const contentConflict = (errorCode: string, message: string) =>
  new ConflictException({
    statusCode: 409,
    error: 'Conflict',
    message,
    errorCode,
  });

export const referenceNotFound = (message: string) =>
  new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message,
    errorCode: 'reference_not_found',
  });
