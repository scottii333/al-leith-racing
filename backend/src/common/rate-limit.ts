import { Injectable, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Member } from '../auth/member.js';

// OWASP API4 and API6. Posting (comments, horses, races, phones) gets this tighter limit per address.
export const POSTING_LIMIT = { default: { limit: 20, ttl: 60_000 } };

// Deleting an account is final, so a few tries a minute is plenty.
export const ACCOUNT_DELETE_LIMIT = { default: { limit: 3, ttl: 60_000 } };

// Liking and unliking are quick taps, so they get a little more room than posting.
export const LIKE_LIMIT = { default: { limit: 30, ttl: 60_000 } };

// One update can need five upload links, so asking for links is allowed more often than posting.
export const UPLOAD_LINK_LIMIT = { default: { limit: 60, ttl: 60_000 } };

@Injectable()
class MemberThrottlerGuard extends ThrottlerGuard {
  // Members are counted by account, so people sharing one phone network never block each other.
  protected override getTracker(req: Record<string, unknown>) {
    const member = req['user'] as Member | undefined;
    return member
      ? Promise.resolve(`member:${member.id}`)
      : super.getTracker(req);
  }
}

// Imported right after sign-in, so the member is known and the limit applies before any permission check.
@Module({
  imports: [
    ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 120 }] }),
  ],
  providers: [{ provide: APP_GUARD, useClass: MemberThrottlerGuard }],
})
export class RateLimitModule {}
