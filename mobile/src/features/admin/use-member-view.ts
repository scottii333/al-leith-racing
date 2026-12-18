import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useMember } from '@/lib/api/members';

import { memberView } from './member-list';

/** One account for a member's page or sheet, by the untrusted id in its link, and how to ask again. */
export function useMemberView(link: unknown) {
  const server = useMember(link);
  const slow = useSlowWait(server.waiting);
  const view = memberView({ member: server.member, slow, failed: server.failed });
  // The note only fits a page that is showing a saved account; the problem view has Try again.
  const pull = usePullRefresh(server.reload, server.failed && view.show === 'page');
  return { view, retry: server.reload, pull };
}
