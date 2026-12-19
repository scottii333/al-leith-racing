import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { toPage } from '../common/paging.js';
import { UpdatePolicy } from './updates.policy.js';
import { UpdatesRepository } from './updates.repository.js';
import { pgErrorCode, UNIQUE_VIOLATION } from '../database/errors.js';
import { VideoLinks } from './video-links.js';
import {
  contentTypeOfKey,
  MEDIA_TYPES,
  mediaKeyPrefix,
} from './media-rules.js';
import { MediaStorage, UPLOAD_LINK_SECONDS } from './media-storage.js';
import {
  writeLikesCursor,
  type CreateUpdate,
  type Feed,
  type LikersPage,
  type UploadRequest,
} from './updates.schemas.js';

type UpdateRow = NonNullable<Awaited<ReturnType<UpdatesRepository['find']>>>;

@Injectable()
export class UpdatesService {
  constructor(
    private readonly updates: UpdatesRepository,
    private readonly authorization: AuthorizationService,
    private readonly links: VideoLinks,
    private readonly storage: MediaStorage,
  ) {}

  async feed(member: Member, query: Feed) {
    const rows = await this.updates.feed(member, query);
    const { items, next } = toPage(rows, query.limit, (last) => last.id);
    return { items: await this.withMedia(items), next };
  }

  async unseenCount(member: Member) {
    return { count: await this.updates.unseenCount(member) };
  }

  markSeen(member: Member) {
    return this.updates.markSeen(member);
  }

  async findOne(member: Member, id: string) {
    const [update] = await this.withMedia([await this.findVisible(member, id)]);
    return update!;
  }

  // Other features use this too: an update a member cannot see is "not found" (R3).
  async findVisible(member: Member, id: string): Promise<UpdateRow> {
    const update = await this.updates.find(member, id);
    if (!update) throw new NotFoundException('Update not found');
    return update;
  }

  async remove(member: Member, id: string) {
    const update = await this.findVisible(member, id);
    await this.authorization.authorize(UpdatePolicy, 'delete', member, update);
    if (!(await this.updates.hide(member, id)))
      throw new NotFoundException('Update not found');
  }
  async restore(member: Member, id: string) {
    if (!(await this.updates.restore(member, id)))
      throw new NotFoundException('Hidden update not found');
  }

  async like(member: Member, id: string) {
    await this.findVisible(member, id);
    await this.updates.like(id, member.id);
  }

  async unlike(member: Member, id: string) {
    await this.findVisible(member, id);
    await this.updates.unlike(id, member.id);
  }

  // Everyone who may see the update may see who liked it (R6); only the name and role go out, never the email.
  async likers(member: Member, id: string, page: LikersPage) {
    await this.findVisible(member, id);
    const rows = await this.updates.likers(id, page);
    return toPage(rows, page.limit, (last) =>
      writeLikesCursor(last.likedAt, last.id),
    );
  }

  // R5: only owners and the admin count in "Seen by"; a trainer watching is not recorded.
  async recordView(member: Member, id: string) {
    await this.findVisible(member, id);
    if (member.role !== 'trainer') await this.updates.recordView(id, member.id);
  }

  async viewers(member: Member, id: string) {
    const update = await this.findVisible(member, id);
    await this.authorization.authorize(
      UpdatePolicy,
      'seeViews',
      member,
      update,
    );
    return { items: await this.updates.viewers(id) };
  }

  // Every file of the updates shown, as links.
  private async withMedia(rows: UpdateRow[]) {
    const files = await this.updates.readyMedia(rows.map((row) => row.id));
    const linked = await Promise.all(
      files.map(
        async ({
          updateId,
          id,
          position,
          kind,
          seconds,
          mediaKey,
          posterKey,
        }) => ({
          updateId,
          file: {
            id,
            position,
            kind,
            seconds,
            url: await this.links.link(mediaKey),
            posterUrl: await this.links.link(posterKey),
          },
        }),
      ),
    );
    return rows.map(
      ({
        trainerId,
        trainerName,
        horseId,
        horseSlug,
        horseName,
        ...update
      }) => {
        const media = linked
          .filter((entry) => entry.updateId === update.id)
          .map((entry) => entry.file);
        return {
          ...update,
          trainer: { id: trainerId, fullName: trainerName },
          horse: horseId
            ? { id: horseId, slug: horseSlug, name: horseName }
            : null,
          media,
        };
      },
    );
  }

  // A trainer asks for a link to upload one file; its name is made here, under their own folder.
  async requestUpload(member: Member, { contentType, bytes }: UploadRequest) {
    const key = `${mediaKeyPrefix(member.id)}${randomUUID()}.${MEDIA_TYPES[contentType].ext}`;
    return {
      key,
      uploadUrl: await this.storage.uploadLink(key, contentType, bytes),
      headers: { 'Content-Type': contentType },
      expiresInSeconds: UPLOAD_LINK_SECONDS,
    };
  }

  // The update is made only when every file really is in storage, is the trainer's own and fits its limit (R4).
  async create(member: Member, input: CreateUpdate) {
    const media = await this.checkedMedia(member, input.media);
    if (
      input.horseId &&
      !(await this.updates.ownsHorse(member.id, input.horseId))
    )
      throw new BadRequestException('Choose one of your horses');
    const { id } = await this.updates
      .create(member, { ...input, media })
      .catch((error: unknown) => {
        // A file used by another update already: the same answer as any other file that is not theirs to use.
        if (pgErrorCode(error) === UNIQUE_VIOLATION)
          throw new BadRequestException('A file is not yours or is used twice');
        throw error;
      });
    return this.findOne(member, id);
  }

  private async checkedMedia(member: Member, files: CreateUpdate['media']) {
    const keys = files.map((file) => file.key);
    if (
      new Set(keys).size !== keys.length ||
      !keys.every((key) => key.startsWith(mediaKeyPrefix(member.id)))
    )
      throw new BadRequestException('A file is not yours or is used twice');
    return Promise.all(
      files.map(async ({ key, seconds }) => {
        const type = contentTypeOfKey(key)!;
        const { kind, maxBytes } = MEDIA_TYPES[type];
        const stored = await this.storage.inspect(key);
        if (!stored)
          throw new BadRequestException('A file did not arrive. Try again.');
        if (
          stored.contentType !== type ||
          stored.bytes < 1 ||
          stored.bytes > maxBytes
        )
          throw new BadRequestException(
            'A file is the wrong type or too large',
          );
        return { key, kind, seconds };
      }),
    );
  }
}
