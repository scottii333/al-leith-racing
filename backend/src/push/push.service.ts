import { Injectable, Logger } from '@nestjs/common';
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

type Outcome = PushResult | 'skipped';
type Counts = { sent: number; dead: number; failed: number };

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

async function inGroups<T>(items: T[], work: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += AT_ONCE)
    await Promise.all(items.slice(i, i + AT_ONCE).map(work));
}

// A saved notification becomes a push exactly once: each is claimed in the database before it is sent (decision 0112).
@Injectable()
export class PushService {
  private readonly log = new Logger(PushService.name);
  private running: Promise<void> | undefined;
  private again = false;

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

  private async loop(): Promise<void> {
    do {
      this.again = false;
      try {
        if (await this.round()) this.again = true;
      } catch {
        this.log.error('Push round failed');
      }
    } while (this.again);
    this.running = undefined;
  }

  // Returns true when a full batch was taken, so the next round looks for more.
  private async round(): Promise<boolean> {
    const notices = await this.repository.claimNotifications(BATCH);
    const news = await this.repository.claimWinsForVisitors(BATCH);
    if (notices.length === 0 && news.length === 0) return false;
    const endpoints = new Map<string, Promise<string | undefined>>();
    const endpointOf = (phone: PhoneRow) => {
      let found = endpoints.get(phone.id);
      if (!found) {
        found = this.endpointOf(phone);
        endpoints.set(phone.id, found);
      }
      return found;
    };
    const counts: Counts = { sent: 0, dead: 0, failed: 0 };
    await this.pushNotifications(notices, endpointOf, counts);
    await this.pushWinsToVisitors(news, endpointOf, counts);
    this.log.log(
      `Push round: ${notices.length} notifications, ${news.length} wins for visitors, ${counts.sent} sent, ${counts.dead} phones removed, ${counts.failed} failed`,
    );
    return notices.length === BATCH || news.length === BATCH;
  }

  private async pushNotifications(
    notices: PendingNotification[],
    endpointOf: (phone: PhoneRow) => Promise<string | undefined>,
    counts: Counts,
  ) {
    const phones = await this.repository.phonesOf([
      ...new Set(notices.map((n) => n.profileId)),
    ]);
    const slugs = await this.repository.slugsOfWins(
      notices.flatMap((n) => (n.winId ? [n.winId] : [])),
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
      if (own.length > 0 && outcomes.every((o) => o === 'failed'))
        retry.push(notice.id);
    });
    await this.repository.releaseNotifications(retry);
  }

  // Only a new public win goes to phones with no account (rule R10).
  private async pushWinsToVisitors(
    news: PendingWin[],
    endpointOf: (phone: PhoneRow) => Promise<string | undefined>,
    counts: Counts,
  ) {
    if (news.length === 0) return;
    const phones = await this.repository.visitorPhones();
    const retry: string[] = [];
    await inGroups(news, async (win) => {
      const data = { kind: 'newWin', winId: win.id, slug: win.slug };
      const outcomes = await Promise.all(
        phones.map((phone) =>
          this.deliver(phone, 'newWin', data, endpointOf, counts),
        ),
      );
      if (phones.length > 0 && outcomes.every((o) => o === 'failed'))
        retry.push(win.id);
    });
    await this.repository.releaseWins(retry);
  }

  private async endpointOf(phone: PhoneRow): Promise<string | undefined> {
    if (phone.snsEndpoint) return phone.snsEndpoint;
    try {
      const endpoint = await this.sender.endpointFor(phone.pushToken);
      await this.repository.saveEndpoint(phone.id, endpoint);
      return endpoint;
    } catch {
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
    const result: PushResult = endpoint
      ? await this.sender.send(endpoint, { ...words, data })
      : 'failed';
    counts[
      result === 'sent' ? 'sent' : result === 'dead' ? 'dead' : 'failed'
    ]++;
    if (result === 'dead') await this.forget(phone, endpoint);
    return result;
  }

  private async forget(phone: PhoneRow, endpoint: string | undefined) {
    await this.repository.forgetPhone(phone.id);
    if (endpoint) await this.sender.forget(endpoint);
  }
}
