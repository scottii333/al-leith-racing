import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyBlock } from '@/components/ui/empty-block';
import { GlassPill } from '@/components/ui/glass-pill';
import type { IconName } from '@/components/ui/icon';
import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { backOnce, useBack } from '@/hooks/use-back';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useSheetTop } from '@/hooks/use-sheet-top';

type PlaceholderBack = {
  /** What a screen reader says for Back (a page) or Close (a sheet), already translated. */
  label: string;
  /** Where it goes when no page of its own is behind this one, because a link opened it. */
  fallback: Href;
  /** A sheet that slides up gets a Close button and keeps its own title, not a Back header. */
  sheet?: boolean;
};

type ScreenPlaceholderProps = {
  /** Left out on a page where the canvas draws only Back; a sheet always has one. */
  title?: string;
  /** Already-translated line under the title, for example "This horse could not be found." */
  message: string;
  /** Required, so a page with nothing to show can never be a dead end. */
  back: PlaceholderBack;
  /** A page's own sign above the message, in the empty-screen look; leave out for the plain line. */
  icon?: IconName;
  /** Anything extra to show under the message, such as a link. */
  children?: ReactNode;
};

/** A page or sheet with nothing to show, such as "not found", with the same Back or Close as the real one. */
export function ScreenPlaceholder(props: ScreenPlaceholderProps) {
  return props.back.sheet ? <SheetPlaceholder {...props} /> : <PagePlaceholder {...props} />;
}

function Message({ message, children }: Pick<ScreenPlaceholderProps, 'message' | 'children'>) {
  return (
    <>
      <Text className="text-center text-body text-muted">{message}</Text>
      {children}
    </>
  );
}

function PagePlaceholder({ title, message, back, icon, children }: ScreenPlaceholderProps) {
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="flex-grow self-center"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      <PageHeader title={title} backLabel={back.label} fallback={back.fallback} />
      {icon ? (
        <EmptyBlock icon={icon} text={message} muted />
      ) : (
        <View className="flex-1 items-center justify-center gap-sm">
          <Message message={message}>{children}</Message>
        </View>
      )}
    </ScrollView>
  );
}

// The ScrollView is the sheet's root, as in the trainer's sheet: a wrapping flex view would collapse there.
function SheetPlaceholder({ title, message, back, children }: ScreenPlaceholderProps) {
  const close = useBack(back.fallback);
  const padding = useSafePadding({ bottom: spacing.xl, side: spacing.md });
  const top = useSheetTop(spacing.md);
  return (
    <ScrollView
      className="bg-background"
      // Android's sheet takes the drag for itself unless its list says it scrolls inside another one.
      nestedScrollEnabled
      contentContainerClassName="flex-grow pt-md"
      contentContainerStyle={[padding, top]}
    >
      <View className="items-end">
        <GlassPill label={back.label} icon="close" onPress={backOnce(close)} />
      </View>
      <View className="flex-1 items-center justify-center gap-sm">
        {title ? (
          <Text accessibilityRole="header" className="text-label text-foreground">
            {title}
          </Text>
        ) : null}
        <Message message={message}>{children}</Message>
      </View>
    </ScrollView>
  );
}
