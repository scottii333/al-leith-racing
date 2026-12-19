import { ConflictException } from '@nestjs/common';

// The app decides by errorCode, never by the message (content-api.md, section 9).
export const versionConflict = () =>
  new ConflictException('Someone changed this', {
    errorCode: 'version_conflict',
  });
export const nameTaken = () =>
  new ConflictException('A horse with this name is already shown', {
    errorCode: 'name_taken',
  });
export const horseInUse = () =>
  new ConflictException('A shown win uses this horse', {
    errorCode: 'horse_in_use',
  });
export const limitReached = () =>
  new ConflictException('There are too many horses', {
    errorCode: 'limit_reached',
  });
