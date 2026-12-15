import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, text } from '@/lib/api/read';
import { isSystemAdmin, type Session, useSession } from '@/lib/session';

/** An account as our server keeps it (decision 0063): a full name, an email and a role, never a Team page key. */
export type Account = {
  id: string;
  fullName: string;
  email?: string;
  role: AccountRole;
  status: AccountStatus;
};

export const ACCOUNT_ROLES = ['system_admin', 'owner', 'trainer'] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];
const ACCOUNT_STATUSES = ['invited', 'active', 'removed'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

// The same rule as our server's id check (Zod 4 `z.uuid()`), so an id it would refuse is "not found" here.
const ACCOUNT_ID =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/i;

/** The account id from a link, or nothing when it cannot be one. The link is untrusted. */
export function accountIdOf(value: unknown): string | undefined {
  return typeof value === 'string' && ACCOUNT_ID.test(value) ? value : undefined;
}

const role = (value: unknown) => ACCOUNT_ROLES.find((known) => known === value);
const status = (value: unknown) => ACCOUNT_STATUSES.find((known) => known === value);

/**
 * One account of the answer, or nothing when its shape is wrong, so one bad row never blanks the
 * list. An account with no member role ("user") has no access, so it is left out too.
 */
export function readAccount(value: unknown): Account | undefined {
  const row = record(value) ?? {};
  const id = accountIdOf(row.id);
  const fullName = text(row.fullName);
  const accountRole = role(row.role);
  const accountStatus = status(row.status);
  if (!id || !fullName || !accountRole || !accountStatus) return undefined;
  return { id, fullName, email: text(row.email), role: accountRole, status: accountStatus };
}

/** The accounts of an answer, or nothing when the answer is not a list. */
export function readAccountList(data: unknown): Account[] | undefined {
  const items = record(data)?.items;
  if (!Array.isArray(items)) return undefined;
  return items.map(readAccount).filter((account) => account !== undefined);
}

/** Every account, A to Z. Our server answers only the system admin (rule R14). */
export async function loadMembers(call: Call = callApi): Promise<Account[]> {
  const answer = await call('/members');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const accounts = readAccountList(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!accounts) throw new ApiFailure('unavailable');
  return accounts;
}

/** One account, or null when our server has no account with that id. */
export async function loadMember(id: string, call: Call = callApi): Promise<Account | null> {
  const answer = await call(`/members/${encodeURIComponent(id)}`);
  if (!answer.ok) {
    if (answer.problem === 'not-found') return null;
    throw new ApiFailure(answer.problem);
  }
  const account = readAccount(answer.data);
  if (!account) throw new ApiFailure('unavailable');
  return account;
}

/** The saved list's label and whether to ask at all: only the system admin asks, under their own account. */
export function membersQuery(session: Session | undefined) {
  const admin = isSystemAdmin(session) ? session?.userId : undefined;
  return { key: ['members', admin] as const, on: admin !== undefined };
}

/** Where a query stands, in the words the screens use. */
function loadable(query: { data: unknown; fetchStatus: string; isError: boolean }) {
  return {
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError,
  };
}

/** The admin's Members list from our server, saved under the admin's own label (decision 0067). */
export function useMembers() {
  const { key, on } = membersQuery(useSession());
  const query = useQuery({ queryKey: key, queryFn: () => loadMembers(), enabled: on });
  return {
    members: query.data,
    ...loadable(query),
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}

/**
 * One account by the id in a link. Opened from the list, it starts from the list's saved copy, so
 * the page shows at once; a made-up id is never sent.
 */
export function useMember(link: unknown) {
  const client = useQueryClient();
  const { key, on } = membersQuery(useSession());
  const id = accountIdOf(link);
  const query = useQuery({
    queryKey: [...key, id],
    queryFn: () => loadMember(id ?? ''),
    enabled: on && id !== undefined,
    initialData: () => client.getQueryData<Account[]>(key)?.find((account) => account.id === id),
    initialDataUpdatedAt: () => client.getQueryState(key)?.dataUpdatedAt,
  });
  return {
    /** The account, null when our server has none with this id, or nothing while it loads. */
    member: id === undefined ? null : query.data,
    ...loadable(query),
    reload: async () => {
      if (on && id !== undefined) await query.refetch();
    },
  };
}
