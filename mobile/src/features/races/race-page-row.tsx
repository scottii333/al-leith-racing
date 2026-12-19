import { type Href, Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { caretForward } from '@/components/ui/arrow-icons';
import { Icon, type IconName } from '@/components/ui/icon';
import { size, spacing } from '@/constants/theme';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';

type PageRowProps = {
  icon: IconName;
  caption: string;
  value: string;
  label: string;
  /** The page the row opens; without one the row only names. */
  href?: Href;
};

// The words of a row start after its padding, its round icon and the gap; the line between rows starts there too.
export const ROW_TEXT_START = spacing.md + size.touch + spacing.compact;

/** A row under the ticket: a round icon, what it is, the name, and an arrow when it opens a page. */
export function PageRow({ icon, caption, value, label, href }: PageRowProps) {
  const theme = useTheme();
  const content = (
    <>
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.touch, height: size.touch }}
      >
        <Icon name={icon} size={22} color={theme.primary} />
      </View>
      <View className="flex-1 gap-hair" style={{ minWidth: 0 }}>
        <Text className="text-caption text-muted">{caption}</Text>
        <Text className="text-body font-semibold text-foreground" numberOfLines={1}>
          {value}
        </Text>
      </View>
    </>
  );
  const row = 'flex-row items-center gap-compact px-md py-compact';
  // 74 inside the card's 1-point edge, so a row is 76 tall as on the canvas.
  const tall = { minHeight: size.touch + spacing.md * 2 - spacing.hair * 2 };

  if (!href) {
    return (
      <View accessible accessibilityLabel={label} className={row} style={tall}>
        {content}
      </View>
    );
  }
  return (
    <Link href={href} onPress={guardLinkPress} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`${row} active:opacity-70`}
        style={tall}
      >
        {content}
        <Icon name={caretForward()} size={16} color={theme.muted} />
      </Pressable>
    </Link>
  );
}
