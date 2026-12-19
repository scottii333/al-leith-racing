import { BadRequestException, ConflictException } from '@nestjs/common';

// The app decides by status and errorCode, never by the words (docs/content-api.md, section 2).
export type WinErrorCode =
  | 'version_conflict'
  | 'win_exists'
  | 'horse_hidden'
  | 'alt_required'
  | 'limit_reached';

const TEXT: Record<WinErrorCode, string> = {
  version_conflict: 'Someone changed this',
  win_exists: 'This win is already there',
  horse_hidden: 'The horse of this win is hidden',
  alt_required: 'Describe the photo first',
  limit_reached: 'No more wins can be added',
};

export const winConflict = (errorCode: WinErrorCode) =>
  new ConflictException({
    statusCode: 409,
    error: 'Conflict',
    message: TEXT[errorCode],
    errorCode,
  });

export const referenceNotFound = () =>
  new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message: 'Unknown horse or trainer',
    errorCode: 'reference_not_found',
  });
