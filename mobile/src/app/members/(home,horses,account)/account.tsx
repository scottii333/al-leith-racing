import { MemberAccountScreen } from '@/features/profile/member-account-screen';
import { useTrainerRows } from '@/features/profile/use-trainer-rows';
import { useTranslation } from '@/i18n';
import { getMember, type TeamKey } from '@/lib/data/team';
import { useSession } from '@/lib/session';

/**
 * Members' Account tab: photo, name and the role's label, no bio (decision 0027). A trainer also
 * sees how many updates, races and horses they have. Decided by the signed-in role.
 */
export default function MembersAccountRoute() {
  const { t } = useTranslation();
  const session = useSession();
  if (!session) return null;
  if (session.role === 'trainer') return <TrainerAccount trainer={session.trainerKey} />;
  return (
    <MemberAccountScreen
      name={session.fullName ?? t(`members.roles.${session.role}`)}
      badge={t(`members.roles.${session.role}`)}
    />
  );
}

function TrainerAccount({ trainer }: { trainer: TeamKey }) {
  const { t } = useTranslation();
  const rows = useTrainerRows(trainer);
  return (
    <MemberAccountScreen
      name={t(`team.members.${trainer}.name`)}
      badge={t('members.roles.trainer')}
      photo={getMember(trainer)?.photo}
      rows={rows}
    />
  );
}
