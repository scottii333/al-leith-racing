import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { toPage } from '../common/paging.js';
import { requireAllowedWords } from '../common/words-allowed.js';
import { PhotoFiles } from '../photos/photo-files.js';
import { MediaStorage, UPLOAD_LINK_SECONDS } from '../storage/media-storage.js';
import { MEDIA_TYPES } from '../storage/media-types.js';
import { UpdatePolicy } from './updates.policy.js';
import { UpdatesRepository } from './updates.repository.js';
import { VideoLinks } from './video-links.js';
import { checkedMedia, fileInUse } from './media-check.js';
import { mediaKeyPrefix } from './media-rules.js';
import {
  writeLikesCursor,
  type CreateUpdate,
  type Feed,
  type LikersPage,
  type ViewersPage,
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
    private readonly photos: PhotoFiles,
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
    const result = await this.updates.restore(member, id);
    if (result === 'not-found')
      throw new NotFoundException('Hidden update not found');
    if (result === 'files-gone')
      throw new ConflictException(
        'The photos and videos of this update were deleted, so it cannot be brought back',
      );
  }

  async like(member: Member, id: string) {
    await this.findVisible(member, id);
    await this.updates.like(id, member.id);
  }

  async unlike(member: Member, id: string) {
    await this.findVisible(member, id);
    await this.updates.unlike(id, member.id);
  }

  // Everyone who may see the update may see who liked it (R6); only the name, role and photo link go out, never the email.
  async likers(member: Member, id: string, page: LikersPage) {
    await this.findVisible(member, id);
    const rows = await this.updates.likers(id, page);
    const { items, next } = toPage(rows, page.limit, (last) =>
      writeLikesCursor(last.likedAt, last.id),
    );
    return {
      items: await Promise.all(items.map((row) => this.withPhotoUrl(row))),
      next,
    };
  }

  // R5: only owners and the admin count in "Seen by"; a trainer watching is not recorded.
  async recordView(member: Member, id: string) {
    await this.findVisible(member, id);
    if (member.role !== 'trainer') await this.updates.recordView(id, member.id);
  }

  async viewers(member: Member, id: string, page: ViewersPage) {
    const update = await this.findVisible(member, id);
    await this.authorization.authorize(
      UpdatePolicy,
      'seeViews',
      member,
      update,
    );
    const rows = await this.updates.viewers(id, page);
    const { items, next } = toPage(rows, page.limit, (last) =>
      writeLikesCursor(last.lastSeenAt, last.id),
    );
    return {
      items: await Promise.all(items.map((row) => this.withPhotoUrl(row))),
      next,
    };
  }

  // The stored file name never goes out, only a short-lived link to the person's photo.
  private async withPhotoUrl<T extends { photoKey: string | null }>({
    photoKey,
    ...person
  }: T) {
    return { ...person, photoUrl: await this.photos.url(photoKey) };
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
    return Promise.all(
      rows.map(
        async ({
          trainerId,
          trainerName,
          trainerPhotoKey,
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
            trainer: {
              id: trainerId,
              fullName: trainerName,
              photoUrl: await this.photos.url(trainerPhotoKey),
            },
            horse: horseId
              ? { id: horseId, slug: horseSlug, name: horseName }
              : null,
            media,
          };
        },
      ),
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
    // The same post sent again (a retry or a double tap) is the first one, not a second.
    const first = input.clientId
      ? await this.updates.findByClientId(member.id, input.clientId)
      : undefined;
    if (first) return this.findOne(member, first.id);
    requireAllowedWords(input);
    const media = await checkedMedia(this.storage, member.id, input.media);
    if (
      input.horseId &&
      !(await this.updates.ownsHorse(member.id, input.horseId))
    )
      throw new BadRequestException('Choose one of your horses');
    const { id } = await this.updates
      .create(member, { ...input, media })
      .catch((error: unknown) => {
        throw fileInUse(error);
      });
    return this.findOne(member, id);
  }
}
