import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';
import { getPerson } from '@/lib/data/community';
import { mayView, useSession } from '@/lib/session';

import { AccountProfileScreen } from './account-profile-screen';
import { ProfileView } from './profile-view';

type ProfileScreenProps = {
  personKey: string | undefined;
  /** True when opened on top of another page (Community, Home, a post), so it needs Back. */
  opened?: boolean;
};

/**
 * A trainer's profile, like Instagram: the Al Leith background, photo, name and role (no bio, decision
 * 0027), then Updates and Horses. A Team page trainer never posts; a trainer account's updates come from our server.
 */
export function ProfileScreen({ personKey, opened = false }: ProfileScreenProps) {
  const { t } = useTranslation();
  const session = useSession();
  const found = getPerson(personKey);
  if (!found) return <AccountProfileScreen accountKey={personKey} opened={opened} />;
  const person = mayView(session, [found.member.key]) ? found : undefined;
  if (!person)
    return <ScreenPlaceholder title={t('members.tabs.account')} message={t('profile.notFound')} />;
  const { member } = person;
  const owner = {
    id: member.key,
    name: t(`team.members.${member.key}.name`),
    role: t(`team.members.${member.key}.role`),
    member,
  };
  return <ProfileView owner={owner} own={false} opened={opened} />;
}
