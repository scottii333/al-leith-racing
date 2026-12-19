import { LogoAvatar } from '@/components/ui/logo-avatar';
import { size } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { ContentTrainer } from '@/lib/api/admin-content-trainers';

import { ContentListRow } from '../shared/content-list-row';
import { shownName } from './trainer-list';

type TrainerRowProps = { trainer: ContentTrainer; onPress: () => void };

/** One trainer in the list: photo or logo, name in the app's language, the horse they are known for, and "Hidden" when they are. */
export function TrainerRow({ trainer, onPress }: TrainerRowProps) {
  const { language } = useTranslation();
  return (
    <ContentListRow
      title={shownName(trainer, language)}
      sub={trainer.knownFor}
      hidden={trainer.hidden}
      leading={<LogoAvatar photoUrl={trainer.photoUrl} size={size.avatar} />}
      onPress={onPress}
    />
  );
}
