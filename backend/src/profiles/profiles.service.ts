import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { PhotoFiles } from '../photos/photo-files.js';
import type { PhotoUpload } from '../photos/photos.schemas.js';
import { PushSender } from '../push-sender/push-sender.js';
import { COMMUNITY_RULES_VERSION, mustAcceptRules } from './community-rules.js';
import { ALREADY_SIGNED_IN, MemberAccounts } from './member-accounts.js';
import { ProfilePolicy } from './profiles.policy.js';
import { ProfilesRepository } from './profiles.repository.js';
import { toPage } from '../common/paging.js';
import type { AccountsPage, Invite } from './profiles.schemas.js';

@Injectable()
export class ProfilesService {
  private readonly logger = new Logger(ProfilesService.name);

  constructor(
    private readonly profiles: ProfilesRepository,
    private readonly authorization: AuthorizationService,
    private readonly accounts: MemberAccounts,
    private readonly photos: PhotoFiles,
    private readonly push: PushSender,
  ) {}

  async me(member: Member) {
    const own = await this.profiles.findOwn(member.id);
    if (!own) throw new NotFoundException('Account not found');
    const { rulesVersion, photoKey, ...account } = own;
    // Cognito gives a pass only once the temporary password is replaced, so asking at all means they signed in (issue #194).
    const firstTime = account.status === 'invited';
    if (firstTime) await this.profiles.markSignedIn(member.id);
    return {
      ...account,
      status: firstTime ? 'active' : account.status,
      photoUrl: await this.photos.url(photoKey),
      rulesToAccept: mustAcceptRules(rulesVersion, COMMUNITY_RULES_VERSION),
    };
  }

  // An app showing other rules than the current ones gets 409, so nobody agrees to text they did not see.
  async acceptRules(member: Member, version: number) {
    if (version !== COMMUNITY_RULES_VERSION)
      throw new ConflictException('These are not the current community rules');
    await this.profiles.acceptRules(member.id, version);
    return this.me(member);
  }

  // Every member changes only their own photo, so no id comes from the request (decision 0089).
  requestPhotoUpload(member: Member, input: PhotoUpload) {
    return this.photos.uploadLink(member, 'profiles', member.id, input);
  }

  async setPhoto(member: Member, key: string) {
    await this.photos.check('profiles', member.id, key);
    await this.profiles.setPhoto(member.id, key);
    return this.me(member);
  }

  // The old file stays in storage until the nightly clean-up (decision 0122) deletes it.
  clearPhoto(member: Member) {
    return this.profiles.setPhoto(member.id, null);
  }

  async list({ limit, after }: AccountsPage) {
    const rows = await this.profiles.list(limit, after);
    return this.pageOf(rows, limit);
  }

  async trainers(member: Member, { limit, after }: AccountsPage) {
    const rows = await this.profiles.trainers(member, limit, after);
    return this.pageOf(rows, limit);
  }

  private async pageOf<T extends { id: string; photoKey: string | null }>(
    rows: T[],
    limit: number,
  ) {
    const page = toPage(rows, limit, (last) => last.id);
    return {
      items: await Promise.all(page.items.map((row) => this.shown(row))),
      next: page.next,
    };
  }

  async findOne(id: string) {
    const account = await this.profiles.find(id);
    if (!account) throw new NotFoundException('Account not found');
    return this.shown(account);
  }

  // The stored file name never goes out, only a short-lived link.
  private async shown<T extends { photoKey: string | null }>({
    photoKey,
    ...row
  }: T) {
    return { ...row, photoUrl: await this.photos.url(photoKey) };
  }

  // R14: Cognito makes the account quietly, our database saves it, and only then is the email sent.
  async invite(member: Member, input: Invite) {
    const cognitoId = await this.accounts.create(input.email);
    let id: string;
    try {
      id = await this.profiles.invite(member, { ...input, cognitoId }, () =>
        this.accounts.sendInvite(input.email),
      );
    } catch (error) {
      await this.undoAccount(cognitoId);
      throw error;
    }
    // Outside the undo: once saved and emailed, the account stays even if reading it back fails.
    return this.findOne(id);
  }

  // A temporary password works for 7 days; this has Cognito email a new one, which ends the old one (issue #193).
  async inviteAgain(member: Member, id: string) {
    await this.requireManageable(member, id);
    const result = await this.profiles.inviteAgain(member, id, (email) =>
      this.accounts.sendInvite(email),
    );
    if (result === 'gone') throw new NotFoundException('Account not found');
    if (result === 'signed-in') throw new ConflictException(ALREADY_SIGNED_IN);
    if (result === 'too-soon')
      throw new HttpException(
        'An invite was just sent. Try again in a minute.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
  }

  async rename(member: Member, id: string, fullName: string) {
    await this.requireManageable(member, id);
    if (!(await this.profiles.rename(member, id, fullName)))
      throw new NotFoundException('Account not found');
    return this.findOne(id);
  }

  async remove(member: Member, id: string) {
    await this.requireManageable(member, id);
    const removed = await this.profiles.remove(member, id);
    if (!removed) throw new NotFoundException('Account not found');
    // After the commit and never failing it: our database refuses the person even if Cognito is down.
    await Promise.all([
      this.accounts.endAccess(removed.cognitoId),
      this.push.forgetAll(removed.phones),
    ]);
  }

  // A left-over Cognito account would block inviting this email again, so a failed undo is logged by its id.
  private async undoAccount(cognitoId: string) {
    await this.accounts.delete(cognitoId).catch(() => {
      this.logger.error(`Delete the left-over Cognito account ${cognitoId}`);
    });
  }

  // 404 first, then 403: the admin may see every account but never change their own or another admin's.
  async requireManageable(member: Member, id: string) {
    const target = await this.profiles.find(id);
    if (!target) throw new NotFoundException('Account not found');
    await this.authorization.authorize(ProfilePolicy, 'manage', member, target);
    return target;
  }
}
