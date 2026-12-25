import { ForbiddenException } from '@nestjs/common';
import type { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import type { MemberAccounts } from '../profiles/member-accounts.js';
import type { PushSender } from '../push-sender/push-sender.js';
import { ProfilePolicy } from '../profiles/profiles.policy.js';
import type { ReportsRepository, ReportToClose } from './reports.repository.js';
import { ReportsService } from './reports.service.js';

const admin: Member = {
  id: 'a1',
  fullName: 'Admin',
  role: 'system_admin',
  isReview: false,
};
const report: ReportToClose = {
  id: 'r1',
  kind: 'comment',
  state: 'open',
  updateId: null,
  commentId: 'c1',
  profileId: null,
  authorId: 'p1',
  authorRole: 'owner',
};

function setUp(found: ReportToClose | undefined) {
  const repository = {
    findToClose: vi.fn().mockResolvedValue(found),
    close: vi.fn().mockResolvedValue({ ids: ['r1'], removed: null }),
  };
  const accounts = { endAccess: vi.fn().mockResolvedValue(undefined) };
  const push = { forgetAll: vi.fn().mockResolvedValue(undefined) };
  // The real rule, so the test shows the admin's account is never removed through a report.
  const policy = new ProfilePolicy();
  const authorization = {
    authorize: vi.fn((_policy, _action, member: Member, target) => {
      if (!policy.manage(member, target)) throw new ForbiddenException();
      return Promise.resolve();
    }),
  };
  const service = new ReportsService(
    repository as unknown as ReportsRepository,
    authorization as unknown as AuthorizationService,
    accounts as unknown as MemberAccounts,
    push as unknown as PushSender,
  );
  return { service, repository, accounts, push };
}

describe('ReportsService.close', () => {
  it('closes an open report with the chosen action', async () => {
    const { service, repository } = setUp(report);
    await expect(service.close(admin, 'r1', 'no_action')).resolves.toEqual({
      closed: ['r1'],
    });
    expect(repository.close).toHaveBeenCalledWith('a1', report, 'no_action');
  });

  it('ends the account in Cognito and its phones at SNS only when this close removed it', async () => {
    const { service, repository, accounts, push } = setUp(report);
    await service.close(admin, 'r1', 'remove_access');
    expect(accounts.endAccess).not.toHaveBeenCalled();
    expect(push.forgetAll).not.toHaveBeenCalled();
    const phones = [{ snsEndpoint: 'e1' }];
    repository.close.mockResolvedValue({
      ids: ['r1'],
      removed: { cognitoId: 'sub-1', phones },
    });
    await service.close(admin, 'r1', 'remove_access');
    expect(accounts.endAccess).toHaveBeenCalledWith('sub-1');
    expect(push.forgetAll).toHaveBeenCalledWith(phones);
  });

  it('answers 404 for a report that does not exist and 409 for one already closed', async () => {
    await expect(
      setUp(undefined).service.close(admin, 'r1', 'no_action'),
    ).rejects.toMatchObject({ status: 404 });
    const { service, repository } = setUp({ ...report, state: 'closed' });
    await expect(service.close(admin, 'r1', 'no_action')).rejects.toMatchObject(
      { status: 409 },
    );
    expect(repository.close).not.toHaveBeenCalled();
  });

  it('answers 409 when another close got there first', async () => {
    const { service, repository } = setUp(report);
    repository.close.mockResolvedValue('not-open');
    await expect(service.close(admin, 'r1', 'no_action')).rejects.toMatchObject(
      { status: 409 },
    );
  });

  it('refuses Remove content on an account, which has no content to remove', async () => {
    const { service, repository } = setUp({
      ...report,
      kind: 'member',
      commentId: null,
      profileId: 'p1',
    });
    await expect(
      service.close(admin, 'r1', 'remove_content'),
    ).rejects.toMatchObject({ status: 400 });
    expect(repository.close).not.toHaveBeenCalled();
  });

  it("never removes the access of a system admin, the admin's own account included", async () => {
    for (const author of [
      { authorId: 'a2', authorRole: 'system_admin' as const },
      { authorId: admin.id, authorRole: 'system_admin' as const },
    ]) {
      const { service, repository } = setUp({ ...report, ...author });
      await expect(
        service.close(admin, 'r1', 'remove_access'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repository.close).not.toHaveBeenCalled();
    }
  });
});
