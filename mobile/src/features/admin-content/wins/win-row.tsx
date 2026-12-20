import { Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { AdminWin } from '@/lib/api/admin-content-wins';
import { formatDate } from '@/lib/format-date';

import { contentRowLabel } from '../shared/content-row-label';
import { HiddenPill } from '../shared/hidden-pill';
import { racecourseOf, raceNameOf } from './win-list';

// The canvas draws the win's photo 52 across with 10 corners.
const THUMB = 52;
const CORNER = 10;

type WinRowProps = { win: AdminWin; horse: string; onPress: () => void };

/** One win in the admin's list: its photo, the horse, the race, and where and when; "Hidden" when it is. */
export function WinRow({ win, horse, onPress }: WinRowProps) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const race = raceNameOf(win, language);
  const place = `${racecourseOf(win, language)} \u00b7 ${formatDate(win.raceDate, language)}`;
  const title = horse || race;
  const muted = win.hidden ? 'text-muted' : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={contentRowLabel({
        open: t('admin.open', { name: title }),
        sub: `${race}, ${place}`,
        hidden: win.hidden ? t('adminContent.hidden') : undefined,
      })}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact px-md py-compact active:opacity-70"
    >
      <View style={win.hidden ? { opacity: 0.6 } : undefined}>
        <LogoAvatar photoUrl={win.photoUrl} size={THUMB} corner={CORNER} />
      </View>
      <View className="flex-1 gap-hair">
        <Text className={`text-body font-semibold ${win.hidden ? muted : 'text-foreground'}`}>
          {title}
        </Text>
        {horse ? (
          <Text numberOfLines={1} className={`text-caption ${win.hidden ? muted : 'text-primary'}`}>
            {race}
          </Text>
        ) : null}
        <Text className={`text-caption ${win.hidden ? muted : 'text-primary'}`}>{place}</Text>
      </View>
      {win.hidden ? <HiddenPill /> : null}
      <Icon name={arrowForward()} size={14} color={theme.muted} />
    </Pressable>
  );
}
