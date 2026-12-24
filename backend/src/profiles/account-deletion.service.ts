import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { SignedInMember } from '../auth/member.js';
import { PushSender } from '../push-sender/push-sender.js';
import { MediaStorage } from '../storage/media-storage.js';
import {
  AccountDeletionRepository,
  LAST_ADMIN,
  type ErasedAccount,
} from './account-deletion.repository.js';
import {
  LAST_SYSTEM_ADMIN,
  requireFreshSignIn,
} from './account-deletion.rules.js';
import { MemberAccounts } from './member-accounts.js';
import { ProfilesService } from './profiles.service.js';

// Deletes an account for good (R21, decision 0066): the database first, then the sign-in and the files.
@Injectable()
export class AccountDeletion {
  private readonly logger = new Logger(AccountDeletion.name);

  constructor(
    private readonly repository: AccountDeletionRepository,
    private readonly accounts: MemberAccounts,
    private readonly storage: MediaStorage,
    private readonly profiles: ProfilesService,
    private readonly push: PushSender,
  ) {}

  async deleteOwn(member: SignedInMember) {
    requireFreshSignIn(member.authTime, Math.floor(Date.now() / 1000));
    const erased = await this.repository.erase(member, member.id);
    if (erased === LAST_ADMIN)
      throw new ConflictException(
        'Hand over to another system admin before deleting this account',
        { errorCode: LAST_SYSTEM_ADMIN },
      );
    // Already deleted by an earlier try: nothing is left to do, and that is the answer they wanted.
    if (erased) await this.finish(erased);
  }

  // For someone who asked us and cannot open the app (decision 0117). The admin types their own password first, so an unlocked phone is not enough.
  async deleteMember(admin: SignedInMember, id: string) {
    requireFreshSignIn(admin.authTime, Math.floor(Date.now() / 1000));
    const member = await this.profiles.requireManageable(admin, id);
    const erased = await this.repository.erase(member, admin.id);
    // Gone since the check above, or an admin, whom the check already refuses.
    if (!erased || erased === LAST_ADMIN)
      throw new NotFoundException('Account not found');
    await this.finish(erased);
  }

  private async finish(erased: ErasedAccount) {
    // After the commit and never failing it: our database already refuses the person, so a late step is repeated by hand.
    await Promise.all([
      this.endSignIn(erased.cognitoId),
      this.eraseFiles(erased.fileKeys),
      this.push.forgetAll(erased.phones),
    ]);
  }

  // Deleting the Cognito account also ends every pass; if that fails, disabling and signing out still stops them.
  private async endSignIn(cognitoId: string) {
    try {
      await this.accounts.delete(cognitoId);
    } catch {
      this.logger.error(
        `Cognito did not delete the account ${cognitoId}: delete it by hand`,
      );
      await this.accounts.endAccess(cognitoId);
    }
  }

  private async eraseFiles(keys: string[]) {
    try {
      await this.storage.deleteMany(keys);
    } catch {
      this.logger.error(
        `Storage did not delete ${keys.length} files: ${keys.join(' ')}`,
      );
    }
  }
}
