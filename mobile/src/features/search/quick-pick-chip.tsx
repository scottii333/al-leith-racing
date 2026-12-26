import { Image } from 'expo-image';
import { Pressable, Text } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { radius, size, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { QuickPick } from './quick-picks';

type QuickPickChipProps = { pick: QuickPick; onPress: (words: string) => void };

// The photo sits inside the 44-point chip with a small even gap around it.
const PHOTO = size.touch - spacing.xs * 2;
const PIN = 18;

/** One quick pick before typing: a filled pill with a small round photo (or the logo), or a pin for a place. */
export function QuickPickChip({ pick, onPress }: QuickPickChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pick.words}
      onPress={() => onPress(pick.words)}
      className={`min-h-touch flex-row items-center gap-sm rounded-full bg-field pe-md active:opacity-70 ${pick.place ? 'ps-compact' : 'ps-xs'}`}
    >
      <PickMark pick={pick} />
      <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
        {pick.words}
      </Text>
    </Pressable>
  );
}

function PickMark({ pick }: { pick: QuickPick }) {
  const theme = useTheme();
  if (pick.place) {
    return (
      <Icon
        name="map-pin"
        size={PIN}
        color={pick.course ? theme[`venue-${pick.course}`] : theme.muted}
        filled={pick.course !== undefined}
      />
    );
  }
  if (!pick.photo) return <LogoAvatar size={PHOTO} />;
  return (
    <Image
      source={pick.photo}
      accessible={false}
      contentFit="cover"
      contentPosition={pick.focus ?? 'center'}
      style={{ width: PHOTO, height: PHOTO, borderRadius: radius.full }}
    />
  );
}
