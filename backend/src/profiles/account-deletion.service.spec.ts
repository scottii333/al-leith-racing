import { ConflictException, ForbiddenException, Logger } from '@nestjs/common';
import type { SignedInMember } from '../auth/member.js';
import type { MediaStorage } from '../updates/media-storage.js';
import {
  LAST_ADMIN,
  type AccountDeletionRepository,
} from './account-deletion.repository.js';
import { AccountDeletion } from './account-deletion.service.js';
import type { MemberAccounts } from './member-accounts.js';

const now = () => Math.floor(Date.now() / 1000);
const member = (authTime: number | undefined): SignedInMember => ({
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  rulesVersion: 1,
  authTime,
});

const ERASED = { cognitoId: 'sub-1', fileKeys: ['a', 'b'] };

function setUp(erased: unknown) {
  const repository = { erase: vi.fn().mockResolvedValue(erased) };
  const accounts = {
    delete: vi.fn().mockResolvedValue(undefined),
    endAccess: vi.fn().mockResolvedValue(undefined),
  };
  const storage = { deleteMany: vi.fn().mockResolvedValue(undefined) };
  const service = new AccountDeletion(
    repository as unknown as AccountDeletionRepository,
    accounts as unknown as MemberAccounts,
    storage as unknown as MediaStorage,
  );
  return { service, repository, accounts, storage };
}

describe('AccountDeletion.deleteOwn', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('erases the database first, then the Cognito account and the files', async () => {
    const { service, repository, accounts, storage } = setUp(ERASED);
    await service.deleteOwn(member(now()));
    expect(repository.erase).toHaveBeenCalledTimes(1);
    expect(accounts.delete).toHaveBeenCalledWith('sub-1');
    expect(accounts.endAccess).not.toHaveBeenCalled();
    expect(storage.deleteMany).toHaveBeenCalledWith(['a', 'b']);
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
