import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { COMMUNITY_RULES_VERSION, mustAcceptRules } from './community-rules.js';
import { MemberAccounts } from './member-accounts.js';
import { ProfilePolicy } from './profiles.policy.js';
import { ProfilesRepository } from './profiles.repository.js';
import type { ChangeRole, Invite } from './profiles.schemas.js';

@Injectable()
export class ProfilesService {
  private readonly logger = new Logger(ProfilesService.name);

  constructor(
    private readonly profiles: ProfilesRepository,
    private readonly authorization: AuthorizationService,
    private readonly accounts: MemberAccounts,
  ) {}

  async me(member: Member) {
    const own = await this.profiles.findOwn(member.id);
    if (!own) throw new NotFoundException('Account not found');
    const { rulesVersion, ...account } = own;
    return {
      ...account,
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

  async list() {
    return { items: await this.profiles.list() };
  }

  async trainers() {
    return { items: await this.profiles.trainers() };
  }

  async findOne(id: string) {
    const account = await this.profiles.find(id);
    if (!account) throw new NotFoundException('Account not found');
    return account;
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

  async rename(member: Member, id: string, fullName: string) {
    await this.check(member, id);
    if (!(await this.profiles.rename(member, id, fullName)))
      throw new NotFoundException('Account not found');
    return this.findOne(id);
  }

  async changeRole(member: Member, id: string, input: ChangeRole) {
    await this.check(member, id);
    if (!(await this.profiles.changeRole(member, id, input)))
      throw new NotFoundException('Account not found');
    return this.findOne(id);
  }

  async remove(member: Member, id: string) {
    await this.check(member, id);
    if (!(await this.profiles.remove(member, id)))
      throw new NotFoundException('Account not found');
  }

  // A left-over Cognito account would block inviting this email again, so a failed undo is logged by its id.
  private async undoAccount(cognitoId: string) {
    await this.accounts.delete(cognitoId).catch(() => {
      this.logger.error(`Delete the left-over Cognito account ${cognitoId}`);
    });
  }

  // 404 first, then 403: the admin may see every account but never change their own or another admin's.
  private async check(member: Member, id: string) {
    const target = await this.profiles.find(id);
    if (!target) throw new NotFoundException('Account not found');
    await this.authorization.authorize(ProfilePolicy, 'manage', member, target);
  }
}
