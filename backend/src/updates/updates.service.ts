import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { toPage } from '../common/paging.js';
import { UpdatePolicy } from './updates.policy.js';
import { UpdatesRepository } from './updates.repository.js';
import { VideoLinks } from './video-links.js';
import {
  writeLikesCursor,
  type Feed,
  type LikersPage,
} from './updates.schemas.js';

type UpdateRow = NonNullable<Awaited<ReturnType<UpdatesRepository['find']>>>;

@Injectable()
export class UpdatesService {
  constructor(
    private readonly updates: UpdatesRepository,
    private readonly authorization: AuthorizationService,
    private readonly links: VideoLinks,
  ) {}

  async feed(member: Member, query: Feed) {
    const rows = await this.updates.feed(member, query);
    const { items, next } = toPage(rows, query.limit, (last) => last.id);
    return { items: await this.withVideos(items), next };
  }

  async unseenCount(member: Member) {
    return { count: await this.updates.unseenCount(member) };
  }

  markSeen(member: Member) {
    return this.updates.markSeen(member);
  }

  async findOne(member: Member, id: string) {
    const [update] = await this.withVideos([
      await this.findVisible(member, id),
    ]);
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

  private async withVideos(rows: UpdateRow[]) {
    const videos = await this.updates.readyVideos(rows.map((row) => row.id));
    return rows.map(
      ({
        trainerId,
        trainerName,
        horseId,
        horseSlug,
        horseName,
        ...update
      }) => ({
        ...update,
        trainer: { id: trainerId, fullName: trainerName },
        horse: { id: horseId, slug: horseSlug, name: horseName },
        videos: videos
          .filter((video) => video.updateId === update.id)
          .map(({ id, position, seconds, videoKey, posterKey }) => ({
            id,
            position,
            seconds,
            url: this.links.signedLink(videoKey),
            posterUrl: this.links.signedLink(posterKey),
          })),
      }),
    );
  }
}
