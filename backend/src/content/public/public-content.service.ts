import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PhotoFiles } from '../../photos/photo-files.js';
import { stableFactsAnswer } from '../stable-facts/stable-facts.answer.js';
import { BuiltAnswerCache } from './public-content.cache.js';
import { contentTag, sameTag } from './public-content.etag.js';
import { PublicContentRepository } from './public-content.repository.js';

export type ContentReply =
  | { unchanged: true; tag: string }
  | { unchanged: false; tag: string; body: string };

// Rows of one group, by the id they belong to, in the order they came.
function grouped<T>(rows: T[], by: (row: T) => string, of: (row: T) => string) {
  const groups = new Map<string, string[]>();
  for (const row of rows) {
    const key = by(row);
    groups.set(key, [...(groups.get(key) ?? []), of(row)]);
  }
  return (key: string) => groups.get(key) ?? [];
}

@Injectable()
export class PublicContentService {
  private readonly built = new BuiltAnswerCache();

  constructor(
    private readonly content: PublicContentRepository,
    private readonly photos: PhotoFiles,
  ) {}

  // One cheap question first: nothing changed means no big queries and no new links, and the phone gets a 304.
  async read(ifNoneMatch: string | undefined): Promise<ContentReply> {
    const { latest, rows } = await this.content.fingerprint();
    const tag = contentTag(latest, rows);
    if (sameTag(ifNoneMatch, tag)) return { unchanged: true, tag };
    const kept = this.built.get(tag);
    if (kept) return { unchanged: false, tag, body: kept };
    const body = JSON.stringify(await this.build());
    this.built.set(tag, body);
    return { unchanged: false, tag, body };
  }

  // A photo that cannot get a link is sent as null by PhotoFiles, so a storage problem never hides the content.
  private async build() {
    const [trainerRows, horseLinks, horseRows, winRows, winLinks, facts] =
      await Promise.all([
        this.content.trainers(),
        this.content.trainerHorses(),
        this.content.horses(),
        this.content.wins(),
        this.content.winTrainers(),
        this.content.stableFacts(),
      ]);
    // Without its numbers the answer would be wrong, so it says "not ready" (503) and the app keeps its saved copy.
    if (!facts)
      throw new ServiceUnavailableException({
        statusCode: 503,
        error: 'Service Unavailable',
        message: 'The content is not set up yet',
        errorCode: 'content_not_ready',
      });
    const horseIdsOf = grouped(
      horseLinks,
      (link) => link.trainerId,
      (link) => link.horseId,
    );
    const trainerIdsOf = grouped(
      winLinks,
      (link) => link.winId,
      (link) => link.trainerId,
    );
    const url = (key: string | null) => this.photos.url(key);
    const trainers = await Promise.all(
      trainerRows.map(async ({ photoKey, ...trainer }) => ({
        ...trainer,
        photoUrl: await url(photoKey),
        horseIds: horseIdsOf(trainer.id),
      })),
    );
    const wins = await Promise.all(
      winRows.map(async ({ photoKey, newsPhotoKey, ...win }) => ({
        ...win,
        trainerIds: trainerIdsOf(win.id),
        photoUrl: await url(photoKey),
        newsPhotoUrl: await url(newsPhotoKey),
      })),
    );
    return {
      asOf: new Date().toISOString(),
      trainers,
      horses: horseRows,
      wins,
      stableFacts: stableFactsAnswer(facts),
    };
  }
}
