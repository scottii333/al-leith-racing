import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { pgErrorCode } from '../database/errors.js';
import { PushSender, type PushResult } from '../push-sender/push-sender.js';
import { pushWords } from './push-words.js';
import {
  PushRepository,
  type PendingNotification,
  type PendingWin,
  type PhoneRow,
} from './push.repository.js';

const BATCH = 100;
const AT_ONCE = 10;
const MAX_TRIES = 3;
// Long enough for a passing trouble to end, short enough for several tries before the news is too old.
export const RETRY_AFTER_MS = 60_000;

type Outcome = PushResult | 'skipped';
type Counts = Record<PushResult, number>;

// What the app needs to open the right page on a tap: the kind and the ids, never words a person wrote.
function dataOf(
  n: PendingNotification,
  slugs: ReadonlyMap<string, string>,
): Record<string, string> {
  const data: Record<string, string> = { kind: n.kind };
  const slug = n.winId ? slugs.get(n.winId) : undefined;
  if (slug) data.slug = slug;
  const ids = {
    updateId: n.updateId,
    horseId: n.horseId,
    winId: n.winId,
    raceDayId: n.raceDayId,
    raceEntryId: n.raceEntryId,
    reportId: n.reportId,
  };
  for (const [name, id] of Object.entries(ids)) if (id) data[name] = id;
  return data;
}

// Only the name and the code: a database error's words can hold the saved values.
const codeOf = (error: unknown) => {
  const { name = 'Error', code } = error as { name?: string; code?: string };
  return [name, pgErrorCode(error) ?? code].filter(Boolean).join(' ');
};

async function inGroups<T>(items: T[], work: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += AT_ONCE)
    await Promise.all(items.slice(i, i + AT_ONCE).map(work));
}

// A saved notification becomes a push exactly once: each is claimed in the database before it is sent (decision 0112).
@Injectable()
export class PushService implements OnModuleDestroy {
  private readonly log = new Logger(PushService.name);
  private running: Promise<void> | undefined;
  private again = false;
  private retry: NodeJS.Timeout | undefined;
  // Tries used by each line that was put back; a restart starts the count again.
  private readonly tries = new Map<string, number>();
  // Lines that could not be put back still count as sent, so they are kept here until it works.
  private readonly owedNotifications = new Set<string>();
  private readonly owedWins = new Set<string>();

  constructor(
    private readonly sender: PushSender,
    private readonly repository: PushRepository,
  ) {}

  // Fire and forget: a failed push never fails the comment, like or win that caused it.
  flush(): Promise<void> {
    if (!this.sender.configured) return Promise.resolve();
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.loop();
    return this.running;
  }

  onModuleDestroy(): void {
    clearTimeout(this.retry);
  }

  // A round otherwise starts only after a save, and nothing may be saved before the news is too old.
  private retryLater(): void {
    this.retry ??= setTimeout(() => {
      this.retry = undefined;
      void this.flush();
    }, RETRY_AFTER_MS).unref();
  }

  private async loop(): Promise<void> {
    do {
      this.again = false;
      try {
        if (await this.round()) this.again = true;
      } catch (error) {
        this.log.error(`Push round failed. ${codeOf(error)}`);
        this.retryLater();
      }
    } while (this.again);
    this.running = undefined;
  }

  // Returns true when a full batch was taken and pushes get through, so the next round looks for more.
  private async round(): Promise<boolean> {
    const endpoints = new Map<string, Promise<string | undefined>>();
    const endpointOf = (phone: PhoneRow) => {
      let found = endpoints.get(phone.id);
      if (!found) {
        found = this.endpointOf(phone);
        endpoints.set(phone.id, found);
      }
      return found;
    };
    const counts: Counts = { sent: 0, dead: 0, failed: 0, unsure: 0 };
    // First of all, so a line an earlier round could not put back can be claimed again.
    await this.releaseNotifications([]);
    await this.releaseWins([]);
    const notices = await this.repository.claimNotifications(BATCH);
    await this.pushNotifications(notices, endpointOf, counts);
    // Claimed only now, so a failure above leaves the wins for the next round.
    const news = await this.repository.claimWinsForVisitors(BATCH);
    await this.pushWinsToVisitors(news, endpointOf, counts);
    if (notices.length === 0 && news.length === 0) return false;
    this.log.log(
      `Push round: ${notices.length} notifications, ${news.length} wins for visitors, ${counts.sent} sent, ${counts.dead} phones removed, ${counts.failed} failed, ${counts.unsure} maybe sent`,
    );
    // With nothing getting through, the same lines would be claimed again at once, over and over.
    if (counts.sent === 0 && counts.failed > 0) return false;
    return notices.length === BATCH || news.length === BATCH;
  }

  // Claimed lines already count as sent, so if they cannot even be looked up they go back first.
  private async orPutBack<T>(
    lookUp: Promise<T>,
    putBack: () => Promise<void>,
  ): Promise<T> {
    try {
      return await lookUp;
    } catch (error) {
      await putBack();
      throw error;
    }
  }

  private releaseNotifications(ids: string[]): Promise<void> {
    return this.putBack(this.owedNotifications, ids, (all) =>
      this.repository.releaseNotifications(all),
    );
  }

  private releaseWins(ids: string[]): Promise<void> {
    return this.putBack(this.owedWins, ids, (all) =>
      this.repository.releaseWins(all),
    );
  }

  private async putBack(
    owed: Set<string>,
    ids: string[],
    release: (all: string[]) => Promise<void>,
  ): Promise<void> {
    for (const id of ids) owed.add(id);
    if (owed.size === 0) return;
    await release([...owed]);
    owed.clear();
    this.retryLater();
  }

  // A line goes back only if it certainly reached nobody and has a try left; otherwise its count is dropped.
  private goesBack(id: string, outcomes: Outcome[]): boolean {
    const tried = (this.tries.get(id) ?? 0) + 1;
    const back =
      outcomes.length > 0 &&
      outcomes.every((o) => o === 'failed') &&
      tried < MAX_TRIES;
    if (back) this.tries.set(id, tried);
    else this.tries.delete(id);
    return back;
  }

  private async pushNotifications(
    notices: PendingNotification[],
    endpointOf: (phone: PhoneRow) => Promise<string | undefined>,
    counts: Counts,
  ) {
    const [phones, slugs] = await this.orPutBack(
      Promise.all([
        this.repository.phonesOf([...new Set(notices.map((n) => n.profileId))]),
        this.repository.slugsOfWins(
          notices.flatMap((n) => (n.winId ? [n.winId] : [])),
        ),
      ]),
      () => this.releaseNotifications(notices.map((n) => n.id)),
    );
    const retry: string[] = [];
    await inGroups(notices, async (notice) => {
      const own = phones.filter((p) => p.profileId === notice.profileId);
      const outcomes = await Promise.all(
        own.map((phone) =>
          this.deliver(
            phone,
            notice.kind,
            dataOf(notice, slugs),
            endpointOf,
            counts,
          ),
        ),
      );
      if (this.goesBack(notice.id, outcomes)) retry.push(notice.id);
    });
    await this.releaseNotifications(retry);
  }

  // Only a new public win goes to phones with no account (rule R10).
  private async pushWinsToVisitors(
    news: PendingWin[],
    endpointOf: (phone: PhoneRow) => Promise<string | undefined>,
    counts: Counts,
  ) {
    if (news.length === 0) return;
    const phones = await this.orPutBack(this.repository.visitorPhones(), () =>
      this.releaseWins(news.map((win) => win.id)),
    );
    const retry: string[] = [];
    // One win at a time with its phones in groups, so a crowd of phones is never sent to all at once.
    for (const win of news) {
      const data = { kind: 'newWin', winId: win.id, slug: win.slug };
      const outcomes: Outcome[] = [];
      await inGroups(phones, async (phone) => {
        outcomes.push(
          await this.deliver(phone, 'newWin', data, endpointOf, counts),
        );
      });
      if (this.goesBack(win.id, outcomes)) retry.push(win.id);
    }
    await this.releaseWins(retry);
  }

  private async endpointOf(phone: PhoneRow): Promise<string | undefined> {
    if (phone.snsEndpoint) return phone.snsEndpoint;
    try {
      const endpoint = await this.sender.endpointFor(phone.pushToken);
      await this.repository.saveEndpoint(phone.id, endpoint);
      return endpoint;
    } catch (error) {
      this.log.warn(`No address for a phone. ${codeOf(error)}`);
      return undefined;
    }
  }

  private async deliver(
    phone: PhoneRow,
    kind: string,
    data: Record<string, string>,
    endpointOf: (phone: PhoneRow) => Promise<string | undefined>,
    counts: Counts,
  ): Promise<Outcome> {
    const words = pushWords(kind, phone.language);
    if (!words) return 'skipped';
    const endpoint = await endpointOf(phone);
    // Nothing one phone does may stop the round: the other lines are already claimed.
    const result: PushResult = endpoint
      ? await this.sender
          .send(endpoint, { ...words, data })
          .catch((error: unknown) => {
            this.log.warn(`A push could not be made. ${codeOf(error)}`);
            return 'failed' as const;
          })
      : 'failed';
    counts[result]++;
    if (result === 'dead')
      await this.forget(phone, endpoint).catch((error: unknown) => {
        this.log.warn(`A gone phone was not removed. ${codeOf(error)}`);
      });
    return result;
  }

  private async forget(phone: PhoneRow, endpoint: string | undefined) {
    await this.repository.forgetPhone(phone.id);
    if (endpoint) await this.sender.forget(endpoint);
  }
}
