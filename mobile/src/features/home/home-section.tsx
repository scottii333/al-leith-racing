import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';

type HomeSectionProps = {
  title: string;
  /** A link at the end of the heading, such as "See all". */
  action?: { label: string; onPress: () => void };
  /** Let the content run to the screen edges, for a row that swipes sideways and adds its own margins. */
  edgeToEdge?: boolean;
  children: ReactNode;
};

/** A section title in the display font (with an optional link) and the content under it. */
export function HomeSection({ title, action, edgeToEdge = false, children }: HomeSectionProps) {
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.edge });

  return (
    <View className="gap-compact">
      <View
        className="flex-row items-center justify-between gap-md"
        style={{ paddingLeft, paddingRight }}
      >
        <Text
          accessibilityRole="header"
          className="flex-1 font-display text-section text-foreground tablet:text-section-lg"
        >
          {title}
        </Text>
        {action ? (
          <Pressable
            accessibilityRole="link"
            onPress={action.onPress}
            className="min-h-touch justify-center active:opacity-70"
          >
            <Text className="text-label text-primary">{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={edgeToEdge ? undefined : { paddingLeft, paddingRight }}>{children}</View>
    </View>
  );
}
