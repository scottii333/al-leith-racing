import { type Href, useNavigation } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { claimAppOpen, useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

import { tabOfList } from './notice-tab';

/** Classes and side padding for the centred column; rows stretch wider so their tint reaches the screen edges. */
export const COLUMN = 'w-full self-center';

export function useColumnPadding() {
  const { paddingLeft, paddingRight } = useSafePadding({
    side: spacing.md,
  });
  return { paddingLeft, paddingRight };
}

/** One line of the list, whatever it came from. */
export type Line = {
  key: string;
  who: string;
  text: string;
  href: Href;
  unread: boolean;
  avatar: ReactNode;
};

/**
 * Who did it and what happened. Rows are flat with a thin line under each;
 * one not opened yet is tinted edge to edge and has a dot.
 */
export function NoticeRow({ line, onOpen }: { line: Line; onOpen: () => void }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const navigation = useNavigation();
  const column = useColumnPadding();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${line.who} ${line.text}${line.unread ? `, ${t('notifications.unread')}` : ''}`}
      onPress={() => {
        onOpen();
        const tab = tabOfList(line.href);
        if (!tab) return openScreen(line.href);
        // A tab's own list cannot be pushed from inside another tab, so switch to that tab, and
        // take the lock here so the second tap of a double tap opens nothing in it.
        // eslint-disable-next-line no-restricted-syntax
        if (claimAppOpen()) navigation.navigate(tab as never);
      }}
      className={`active:opacity-70 ${line.unread ? 'bg-tint' : ''}`}
    >
      <View
        className={`${COLUMN} min-h-touch flex-row items-center gap-compact py-compact`}
        style={column}
      >
        {line.avatar}
        <Text className="flex-1 text-label font-normal text-foreground">
          <Text className="font-semibold">{line.who}</Text> {line.text}
        </Text>
        {line.unread ? <View className="h-sm w-sm rounded-full bg-badge" /> : null}
      </View>
      {/* A drawn line, not a border, so only the bottom edge shows across the full width. */}
      <View className="h-hair bg-hairline" />
    </Pressable>
  );
}
