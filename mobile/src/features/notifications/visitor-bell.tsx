import { useMemo } from 'react';
import { View } from 'react-native';

import { CountBadge } from '@/components/ui/count-badge';
import { GlassPill } from '@/components/ui/glass-pill';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import { useContent } from '@/lib/content/use-content';
import { useSeenWins } from '@/lib/notifications/seen-wins';

import { bellNumber, bellSpoken } from './bell-number';
import { newWinSlugs, shownWinSlugs } from './visitor-new-wins';

/**
 * The public Home bell, with a red number of the new wins this phone has not seen yet. It reads
 * the content Home already holds, so it asks for nothing more.
 */
export function VisitorBell() {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const { content } = useContent();
  const seen = useSeenWins();
  const count = useMemo(
    () => newWinSlugs(shownWinSlugs(content.wins), seen).length,
    [content, seen],
  );
  const figures = bellNumber(count, language);
  const spoken = bellSpoken(count, language);
  const label = spoken
    ? `${t('notifications.title')}, ${t(spoken.key, { count: spoken.count })}`
    : t('notifications.title');

  return (
    <View>
      <GlassPill label={label} icon="bell" onPress={() => openScreen('/notifications')} />
      {figures ? <CountBadge figures={figures} /> : null}
    </View>
  );
}
