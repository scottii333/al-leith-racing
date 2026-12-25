import {
  ConflictException,
  ForbiddenException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { SignedInMember } from '../auth/member.js';
import type { PushSender } from '../push-sender/push-sender.js';
import type { MediaStorage } from '../storage/media-storage.js';
import {
  LAST_ADMIN,
  type AccountDeletionRepository,
} from './account-deletion.repository.js';
import { AccountDeletion } from './account-deletion.service.js';
import type { MemberAccounts } from './member-accounts.js';
import type { ProfilesService } from './profiles.service.js';

const now = () => Math.floor(Date.now() / 1000);
const member = (authTime: number | undefined): SignedInMember => ({
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
  rulesVersion: 1,
  authTime,
});

const ERASED = {
  cognitoId: 'sub-1',
  fileKeys: ['a', 'b'],
  phones: [{ snsEndpoint: 'e1' }],
};

function setUp(erased: unknown) {
  const repository = { erase: vi.fn().mockResolvedValue(erased) };
  const accounts = {
    delete: vi.fn().mockResolvedValue(undefined),
    endAccess: vi.fn().mockResolvedValue(undefined),
  };
  const storage = { deleteMany: vi.fn().mockResolvedValue(undefined) };
  const profiles = {
    requireManageable: vi.fn().mockResolvedValue({ id: 'm1', role: 'owner' }),
  };
  const push = { forgetAll: vi.fn().mockResolvedValue(undefined) };
  const service = new AccountDeletion(
    repository as unknown as AccountDeletionRepository,
    accounts as unknown as MemberAccounts,
    storage as unknown as MediaStorage,
    profiles as unknown as ProfilesService,
    push as unknown as PushSender,
  );
  return { service, repository, accounts, storage, profiles, push };
}

describe('AccountDeletion.deleteOwn', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('erases the database first, then the Cognito account, the files and the phones at SNS', async () => {
    const { service, repository, accounts, storage, push } = setUp(ERASED);
    await service.deleteOwn(member(now()));
    expect(repository.erase).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: 'p1' }),
      'p1',
    );
    expect(accounts.delete).toHaveBeenCalledWith('sub-1');
    expect(accounts.endAccess).not.toHaveBeenCalled();
    expect(storage.deleteMany).toHaveBeenCalledWith(['a', 'b']);
    expect(push.forgetAll).toHaveBeenCalledWith([{ snsEndpoint: 'e1' }]);
  });

  it('touches nothing when the password was not typed lately', async () => {
    const { service, repository, accounts, storage } = setUp(ERASED);
    await expect(service.deleteOwn(member(now() - 3600))).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.deleteOwn(member(undefined))).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.erase).not.toHaveBeenCalled();
    expect(accounts.delete).not.toHaveBeenCalled();
    expect(storage.deleteMany).not.toHaveBeenCalled();
  });

  it('refuses the last system admin with a code the app knows, and touches nothing', async () => {
    const { service, accounts, storage } = setUp(LAST_ADMIN);
    const refusal = await service
      .deleteOwn(member(now()))
      .catch((e: unknown) => e);
    expect(refusal).toBeInstanceOf(ConflictException);
    expect(
      (refusal as ConflictException).getResponse() as Record<string, unknown>,
    ).toMatchObject({ errorCode: 'last_system_admin' });
    expect(accounts.delete).not.toHaveBeenCalled();
    expect(storage.deleteMany).not.toHaveBeenCalled();
  });

  it('succeeds quietly when the account was already deleted', async () => {
    const { service, accounts, storage } = setUp(undefined);
    await expect(service.deleteOwn(member(now()))).resolves.toBeUndefined();
    expect(accounts.delete).not.toHaveBeenCalled();
    expect(storage.deleteMany).not.toHaveBeenCalled();
  });

  it('still succeeds when Cognito cannot delete, and disables and signs the account out instead', async () => {
    const { service, accounts } = setUp(ERASED);
    accounts.delete.mockRejectedValue(new Error('down'));
    await expect(service.deleteOwn(member(now()))).resolves.toBeUndefined();
    expect(accounts.endAccess).toHaveBeenCalledWith('sub-1');
  });

  it('still succeeds when storage cannot delete the files', async () => {
    const { service, accounts, storage } = setUp(ERASED);
    storage.deleteMany.mockRejectedValue(new Error('down'));
    await expect(service.deleteOwn(member(now()))).resolves.toBeUndefined();
    expect(accounts.delete).toHaveBeenCalledWith('sub-1');
  });
});

describe('AccountDeletion.deleteMember (decision 0117)', () => {
  const admin = (authTime: number | undefined): SignedInMember => ({
    ...member(authTime),
    id: 'a1',
    role: 'system_admin',
  });

  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('erases the member in the name of the admin, then the sign-in and the files', async () => {
    const { service, repository, accounts, storage, profiles } = setUp(ERASED);
    await service.deleteMember(admin(now()), 'm1');
    expect(profiles.requireManageable).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a1' }),
      'm1',
    );
    expect(repository.erase).toHaveBeenCalledExactlyOnceWith(
      { id: 'm1', role: 'owner' },
      'a1',
    );
    expect(accounts.delete).toHaveBeenCalledExactlyOnceWith('sub-1');
    expect(storage.deleteMany).toHaveBeenCalledWith(['a', 'b']);
  });

  it('touches nothing when the admin did not type their password lately', async () => {
    const { service, repository, accounts } = setUp(ERASED);
    for (const authTime of [now() - 3600, undefined])
      await expect(
        service.deleteMember(admin(authTime), 'm1'),
      ).rejects.toMatchObject({
        status: 403,
        response: expect.objectContaining({
          errorCode: 'recent_sign_in_required',
        }),
      });
    expect(repository.erase).not.toHaveBeenCalled();
    expect(accounts.delete).not.toHaveBeenCalled();
  });

  it('touches nothing when the admin may not manage the account', async () => {
    const { service, repository, profiles } = setUp(ERASED);
    profiles.requireManageable.mockRejectedValue(new ForbiddenException());
    await expect(service.deleteMember(admin(now()), 'a2')).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.erase).not.toHaveBeenCalled();
  });

  it('answers not found when the account went in the meantime', async () => {
    const { service, accounts, storage } = setUp(undefined);
    await expect(service.deleteMember(admin(now()), 'm1')).rejects.toThrow(
      NotFoundException,
    );
    expect(accounts.delete).not.toHaveBeenCalled();
    expect(storage.deleteMany).not.toHaveBeenCalled();
  });
});
