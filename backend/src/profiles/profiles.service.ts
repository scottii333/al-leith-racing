import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { ProfilePolicy } from './profiles.policy.js';
import { ProfilesRepository } from './profiles.repository.js';
import type { ChangeRole } from './profiles.schemas.js';

type AccountRow = NonNullable<Awaited<ReturnType<ProfilesRepository['find']>>>;

const toView = ({
  trainerId,
  trainerSlug,
  trainerName,
  ...account
}: AccountRow) => ({
  ...account,
  trainer: trainerId
    ? { id: trainerId, slug: trainerSlug, fullName: trainerName }
    : null,
});

@Injectable()
export class ProfilesService {
  constructor(
    private readonly profiles: ProfilesRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  async me(member: Member) {
    const account = await this.profiles.find(member.id);
    if (!account) throw new NotFoundException('Account not found');
    return toView(account);
  }

  async list() {
    return { items: (await this.profiles.list()).map(toView) };
  }

  async findOne(id: string) {
    const account = await this.profiles.find(id);
    if (!account) throw new NotFoundException('Account not found');
    return toView(account);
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

  // 404 first, then 403: the admin may see every account but never change their own or another admin's.
  private async check(member: Member, id: string) {
    const target = await this.profiles.find(id);
    if (!target) throw new NotFoundException('Account not found');
    await this.authorization.authorize(ProfilePolicy, 'manage', member, target);
  }
}
