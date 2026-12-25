import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, lt, lte, ne, or, sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import {
  DAILY_UPLOAD_BYTES,
  DAILY_UPLOAD_FILES,
  dailyUploads,
} from '../database/schema/index.js';

@Injectable()
export class DailyUploadsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Counts one file, or answers false when it no longer fits in the member's day.
  // One statement on the database's own clock, so two servers, or two taps at once, can never both take the last place.
  async count(profileId: string, bytes: number): Promise<boolean> {
    const sameDay = sql`${dailyUploads.day} = excluded.day`;
    const counted = await this.db
      .insert(dailyUploads)
      .values({
        profileId,
        day: sql`(now() at time zone 'Asia/Dubai')::date`,
        files: 1,
        bytes,
      })
      .onConflictDoUpdate({
        target: dailyUploads.profileId,
        set: {
          day: sql`excluded.day`,
          files: sql`case when ${sameDay} then ${dailyUploads.files} else 0 end + 1`,
          bytes: sql`case when ${sameDay} then ${dailyUploads.bytes} else 0 end + excluded.bytes`,
        },
        setWhere: or(
          ne(dailyUploads.day, sql`excluded.day`),
          and(
            lt(dailyUploads.files, DAILY_UPLOAD_FILES),
            lte(
              sql`${dailyUploads.bytes} + excluded.bytes`,
              DAILY_UPLOAD_BYTES,
            ),
          ),
        ),
      })
      .returning({ profileId: dailyUploads.profileId });
    return counted.length === 1;
  }
}
