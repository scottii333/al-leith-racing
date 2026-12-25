import { Logger } from '@nestjs/common';
import { PushSender, type PushResult } from '../push-sender/push-sender.js';
import type {
  PendingNotification,
  PhoneRow,
  PushRepository,
} from './push.repository.js';
import { PushService, RETRY_AFTER_MS } from './push.service.js';

const notice = (id: string, profileId: string): PendingNotification => ({
  id,
  profileId,
  kind: 'newComment',
  updateId: 'u1',
  horseId: null,
  winId: null,
  raceDayId: null,
  raceEntryId: null,
  reportId: null,
});
const phone = (id: string, profileId: string | null = null): PhoneRow => ({
  id,
  profileId,
  pushToken: id,
  snsEndpoint: `endpoint:${id}`,
  language: 'en',
});

// The database and SNS are stand-ins here; test/push.e2e-spec.ts runs the same round on a real database.
function make() {
  const answers = new Map<string, PushResult>();
  const send = vi.fn(async (endpoint: string): Promise<PushResult> => {
    return answers.get(endpoint) ?? 'sent';
  });
  const sender = {
    configured: true,
    send,
    endpointFor: vi.fn(async (token: string) => `endpoint:${token}`),
    forget: vi.fn(async () => undefined),
  };
  const repository = {
    claimNotifications: vi.fn(async (): Promise<PendingNotification[]> => []),
    claimWinsForVisitors: vi.fn(
      async (): Promise<{ id: string; slug: string }[]> => [],
    ),
    phonesOf: vi.fn(async (): Promise<PhoneRow[]> => []),
    visitorPhones: vi.fn(async (): Promise<PhoneRow[]> => []),
    slugsOfWins: vi.fn(async () => new Map<string, string>()),
    releaseNotifications: vi.fn(async (_ids: string[]) => undefined),
    releaseWins: vi.fn(async (_ids: string[]) => undefined),
    saveEndpoint: vi.fn(async () => undefined),
    forgetPhone: vi.fn(async (_id: string) => undefined),
  };
  const service = new PushService(
    sender as unknown as PushSender,
    repository as unknown as PushRepository,
  );
  return { service, sender, repository, answers };
}

describe('PushService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    for (const level of ['log', 'warn', 'error'] as const)
      vi.spyOn(Logger.prototype, level).mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('asks again by itself after a push failed, with no other save', async () => {
    const { service, repository, answers } = make();
    repository.claimNotifications.mockResolvedValueOnce([notice('n1', 'a')]);
    repository.phonesOf.mockResolvedValue([phone('p1', 'a')]);
    answers.set('endpoint:p1', 'failed');
    await service.flush();
    expect(repository.releaseNotifications).toHaveBeenCalledWith(['n1']);
    expect(repository.claimNotifications).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS);

    expect(repository.claimNotifications).toHaveBeenCalledTimes(2);
    // Nothing was put back the second time, so it stops asking.
    await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS * 3);
    expect(repository.claimNotifications).toHaveBeenCalledTimes(2);
  });

  // Behaves like the table: a claimed line is gone until it is put back.
  function waiting(repository: ReturnType<typeof make>['repository']) {
    let due = [notice('n1', 'a')];
    repository.claimNotifications.mockImplementation(async () => due.splice(0));
    repository.releaseNotifications.mockImplementation(async (ids) => {
      due = ids.map((id) => notice(id, 'a'));
    });
    repository.phonesOf.mockResolvedValue([phone('p1', 'a')]);
  }

  it('tries a line three times at most', async () => {
    const { service, sender, repository, answers } = make();
    waiting(repository);
    answers.set('endpoint:p1', 'failed');

    await service.flush();
    await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS * 6);

    expect(sender.send).toHaveBeenCalledTimes(3);
  });

  it('never puts back a push that may have gone, and says so in the log', async () => {
    const { service, sender, repository, answers } = make();
    const logged = vi.spyOn(Logger.prototype, 'log');
    waiting(repository);
    answers.set('endpoint:p1', 'unsure');

    await service.flush();
    await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS * 3);

    expect(sender.send).toHaveBeenCalledTimes(1);
    expect(repository.releaseNotifications).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalledWith(
      expect.stringContaining('0 failed, 1 maybe sent'),
    );
  });

  it.each(['claimNotifications', 'claimWinsForVisitors'] as const)(
    'asks again after a short database error in %s',
    async (step) => {
      const { service, repository } = make();
      repository[step].mockRejectedValueOnce(new Error('database away'));
      await service.flush();

      await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS);

      expect(repository[step]).toHaveBeenCalledTimes(2);
    },
  );

  it('puts a line back in the next round when putting it back failed', async () => {
    const { service, sender, repository, answers } = make();
    waiting(repository);
    repository.releaseNotifications.mockRejectedValueOnce(
      new Error('database away'),
    );
    answers.set('endpoint:p1', 'failed');
    await service.flush();
    answers.clear();

    await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS);

    expect(repository.releaseNotifications).toHaveBeenLastCalledWith(['n1']);
    expect(sender.send).toHaveBeenCalledTimes(2);
  });

  it('puts a win back in the next round when putting it back failed', async () => {
    const { service, repository, answers } = make();
    repository.claimWinsForVisitors.mockResolvedValueOnce([
      { id: 'w1', slug: 'w' },
    ]);
    repository.visitorPhones.mockResolvedValue([phone('v1')]);
    repository.releaseWins.mockRejectedValueOnce(new Error('database away'));
    answers.set('endpoint:v1', 'failed');
    await service.flush();

    await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS);

    expect(repository.releaseWins).toHaveBeenCalledTimes(2);
    expect(repository.releaseWins).toHaveBeenLastCalledWith(['w1']);
  });

  it('asks nothing more after shutdown', async () => {
    const { service, repository, answers } = make();
    repository.claimNotifications.mockResolvedValueOnce([notice('n1', 'a')]);
    repository.phonesOf.mockResolvedValue([phone('p1', 'a')]);
    answers.set('endpoint:p1', 'failed');
    await service.flush();

    service.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS);

    expect(repository.claimNotifications).toHaveBeenCalledTimes(1);
  });

  it('goes on with everyone else when a gone phone cannot be removed', async () => {
    const { service, sender, repository, answers } = make();
    repository.claimNotifications.mockResolvedValueOnce(
      Array.from({ length: 15 }, (_, i) => notice(`n${i}`, `member${i}`)),
    );
    repository.phonesOf.mockResolvedValue(
      Array.from({ length: 15 }, (_, i) => phone(`p${i}`, `member${i}`)),
    );
    repository.claimWinsForVisitors.mockResolvedValueOnce([
      { id: 'w1', slug: 'w' },
    ]);
    repository.visitorPhones.mockResolvedValue([phone('visitor')]);
    answers.set('endpoint:p0', 'dead');
    repository.forgetPhone.mockRejectedValue(new Error('database away'));

    await service.flush();

    expect(sender.send).toHaveBeenCalledTimes(16);
  });

  it('puts the claimed lines back when the phones cannot be read, and leaves the wins', async () => {
    const { service, repository } = make();
    repository.claimNotifications.mockResolvedValueOnce([notice('n1', 'a')]);
    repository.phonesOf.mockRejectedValueOnce(new Error('database away'));

    await service.flush();

    expect(repository.releaseNotifications).toHaveBeenCalledWith(['n1']);
    expect(repository.claimWinsForVisitors).not.toHaveBeenCalled();
  });

  it("puts a win back when the visitors' phones cannot be read", async () => {
    const { service, repository } = make();
    repository.claimWinsForVisitors.mockResolvedValueOnce([
      { id: 'w1', slug: 'w' },
    ]);
    repository.visitorPhones.mockRejectedValueOnce(new Error('database away'));

    await service.flush();

    expect(repository.releaseWins).toHaveBeenCalledWith(['w1']);
  });

  it('sends a new win to at most ten phones at a time', async () => {
    const { service, sender, repository } = make();
    repository.claimWinsForVisitors.mockResolvedValueOnce([
      { id: 'w1', slug: 'first' },
      { id: 'w2', slug: 'second' },
    ]);
    repository.visitorPhones.mockResolvedValue(
      Array.from({ length: 35 }, (_, i) => phone(`v${i}`)),
    );
    let open = 0;
    let most = 0;
    sender.send.mockImplementation(async () => {
      most = Math.max(most, ++open);
      await Promise.resolve();
      open--;
      return 'sent';
    });

    await service.flush();

    expect(sender.send).toHaveBeenCalledTimes(70);
    expect(most).toBe(10);
  });

  const fullBatch = () =>
    Array.from({ length: 100 }, (_, i) => notice(`n${i}`, 'a'));

  it('does not take the same full batch again at once when nothing gets through', async () => {
    const { service, repository, answers } = make();
    repository.claimNotifications
      .mockResolvedValueOnce(fullBatch())
      .mockResolvedValueOnce(fullBatch());
    repository.phonesOf.mockResolvedValue([phone('p1', 'a')]);
    answers.set('endpoint:p1', 'failed');

    await service.flush();

    expect(repository.claimNotifications).toHaveBeenCalledTimes(1);
  });

  it('looks for more after a full batch that got through', async () => {
    const { service, repository } = make();
    repository.claimNotifications.mockResolvedValueOnce(fullBatch());
    repository.phonesOf.mockResolvedValue([phone('p1', 'a')]);

    await service.flush();

    expect(repository.claimNotifications).toHaveBeenCalledTimes(2);
  });
});
