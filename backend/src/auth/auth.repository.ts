import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, ne } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { profiles } from '../database/schema/index.js';
import { isMemberRole, type SignedInMember } from './member.js';

@Injectable()
export class AuthRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // A removed account, or one without a known role (R2), is not a member.
  async findMember(cognitoId: string): Promise<SignedInMember | undefined> {
    const [row] = await this.db
      .select({
        id: profiles.id,
        fullName: profiles.fullName,
        role: profiles.role,
        isReview: profiles.isReview,
        rulesVersion: profiles.rulesVersion,
      })
      .from(profiles)
      .where(
        and(eq(profiles.cognitoId, cognitoId), ne(profiles.status, 'removed')),
      );
    if (!row || !isMemberRole(row.role)) return undefined;
    return { ...row, role: row.role };
  }
}
