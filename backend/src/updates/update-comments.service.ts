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
import { UpdateCommentPolicy } from './updates.policy.js';
import { UpdateCommentsRepository } from './update-comments.repository.js';
import type { PageAfterId } from '../common/paging.js';
import { PhotoFiles } from '../photos/photo-files.js';
import { UpdatesService } from './updates.service.js';

type CommentRow = NonNullable<
  Awaited<ReturnType<UpdateCommentsRepository['find']>>
>;

// Every action first finds the update as the caller sees it, so comments on a hidden update are "not found".
@Injectable()
export class UpdateCommentsService {
  constructor(
    private readonly comments: UpdateCommentsRepository,
    private readonly updates: UpdatesService,
    private readonly authorization: AuthorizationService,
    private readonly photos: PhotoFiles,
  ) {}

  // The role tells the app the writer is the admin, whose comments cannot be reported (decision 0075).
  // The author's stored file name never goes out, only a short-lived link to their photo.
  private async toView({
    profileId,
    authorName,
    authorRole,
    authorPhotoKey,
    ...comment
  }: CommentRow) {
    return {
      ...comment,
      author: {
        id: profileId,
        fullName: authorName,
        role: authorRole,
        photoUrl: await this.photos.url(authorPhotoKey),
      },
    };
  }

  async list(member: Member, updateId: string, page: PageAfterId) {
    await this.updates.findVisible(member, updateId);
    const rows = await this.comments.list(member, updateId, page);
    const { items, next } = toPage(rows, page.limit, (last) => last.id);
    return {
      items: await Promise.all(items.map((row) => this.toView(row))),
      next,
    };
  }

  // Replies of one top-level comment; a reply has none, so asking for them is "not found".
  async listReplies(
    member: Member,
    updateId: string,
    commentId: string,
    page: PageAfterId,
  ) {
    await this.updates.findVisible(member, updateId);
    const parent = await this.comments.find(member, updateId, commentId);
    if (!parent || parent.parentId)
      throw new NotFoundException('Comment not found');
    const rows = await this.comments.listReplies(
      member,
      updateId,
      commentId,
      page,
    );
    const { items, next } = toPage(rows, page.limit, (last) => last.id);
    return {
      items: await Promise.all(items.map((row) => this.toView(row))),
      next,
    };
  }

  async create(
    member: Member,
    updateId: string,
    body: string,
    parentId?: string,
    clientId?: string,
  ) {
    await this.updates.findVisible(member, updateId);
    if (parentId) {
      const parent = await this.comments.find(member, updateId, parentId);
      if (!parent) throw new NotFoundException('Comment not found');
      // One level only: the database refuses it too (decision 0086).
      if (parent.parentId)
        throw new BadRequestException('A reply cannot be answered');
    }
    // The same comment sent again is the first one, so it is not refused when the list has grown since.
    const first = clientId
      ? await this.comments.findByClientId(member.id, clientId)
      : undefined;
    if (!first) requireAllowedWords({ body });
    const saved =
      first ??
      (await this.comments.create(
        updateId,
        member.id,
        body,
        parentId,
        clientId,
      ));
    // A client id is for one post only, so using it for another update is a mistake, not a retry.
    if (saved.updateId !== updateId)
      throw new ConflictException('This post was already sent elsewhere');
    const comment = await this.comments.find(member, updateId, saved.id);
    // Sent again after it was removed: it stays removed.
    if (!comment) throw new NotFoundException('Comment not found');
    return this.toView(comment);
  }

  async edit(member: Member, updateId: string, id: string, body: string) {
    await this.updates.findVisible(member, updateId);
    const comment = await this.comments.find(member, updateId, id);
    if (!comment) throw new NotFoundException('Comment not found');
    await this.authorization.authorize(
      UpdateCommentPolicy,
      'edit',
      member,
      comment,
    );
    requireAllowedWords({ body });
    if (!(await this.comments.edit(member.id, id, body)))
      throw new NotFoundException('Comment not found');
    return this.toView((await this.comments.find(member, updateId, id))!);
  }

  async remove(member: Member, updateId: string, id: string) {
    await this.updates.findVisible(member, updateId);
    const comment = await this.comments.find(member, updateId, id);
    if (!comment) throw new NotFoundException('Comment not found');
    await this.authorization.authorize(
      UpdateCommentPolicy,
      'delete',
      member,
      comment,
    );
    if (!(await this.comments.hide(member, id)))
      throw new NotFoundException('Comment not found');
  }
  async restore(member: Member, updateId: string, id: string) {
    if (!(await this.comments.restore(member, updateId, id)))
      throw new NotFoundException('Hidden comment not found');
  }
}
