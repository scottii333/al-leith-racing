import { useMemo } from 'react';

import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { toStableHorses, useOwnHorses } from '@/lib/api/horses';
import { loadState } from '@/lib/api/load-state';
import { useSession } from '@/lib/session';

import { ProfileView } from './profile-screen';
import { useSignedInName } from './use-signed-in-name';

/**
 * A trainer's own Account tab: their profile, made from their account, with Edit profile and Settings
 * (decision 0038). Their horses come from our server; the photo comes with issue #199 and updates with #156.
 */
export function OwnProfileScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const name = useSignedInName();
  const server = useOwnHorses();
  const slow = useSlowWait(server.waiting);
  const horses = useMemo(() => toStableHorses(server.horses), [server.horses]);
  const state = loadState({ loaded: server.horses !== undefined, slow, failed: server.failed });
  if (!session) return null;
  const owner = { id: session.userId, name, role: t(`members.roles.${session.role}`) };
  return (
    <ProfileView
      owner={owner}
      own
      opened={false}
      horses={horses}
      horseLoad={{ state, retry: server.reload }}
    />
  );
}
