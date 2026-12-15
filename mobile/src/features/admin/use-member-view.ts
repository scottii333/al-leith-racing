import { useSlowWait } from '@/hooks/use-slow-wait';
import { useMember } from '@/lib/api/members';

import { memberView } from './member-list';

/** One account for a member's page or sheet, by the untrusted id in its link, and how to ask again. */
export function useMemberView(link: unknown) {
  const server = useMember(link);
  const slow = useSlowWait(server.waiting);
  return {
    view: memberView({ member: server.member, slow, failed: server.failed }),
    retry: server.reload,
  };
}
