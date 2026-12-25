import { type Href, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { arrowBack } from '@/components/ui/arrow-icons';
import { GlassPill } from '@/components/ui/glass-pill';
import { backOnce, useBack } from '@/hooks/use-back';

type PageHeaderProps = {
  /** Left out where the canvas draws only Back, such as an account's page. */
  title?: string;
  /** Spoken by a screen reader for the Back button, already translated. */
  backLabel: string;
  /** A button at the end of the row (right in English, left in Arabic), such as Filter. */
  trailing?: ReactNode;
} & (
  | {
      /** Where Back goes when no page of its own is behind this one (it was opened from a link). */
      fallback: Href;
      backTo?: never;
    }
  | {
      /** The page Back always returns to, even when the app opened straight onto this one. */
      backTo: Href;
      fallback?: never;
    }
);

/** Back and the page's title, for pages opened on top of a tab. */
export function PageHeader({ title, backLabel, trailing, ...target }: PageHeaderProps) {
  const router = useRouter();
  const goBack = useBack(target.fallback ?? target.backTo);
  // dismissTo goes back to that page if it is behind this one, otherwise puts it in this page's place.
  const back = () => (target.backTo !== undefined ? router.dismissTo(target.backTo) : goBack());
  return (
    <View className="flex-row items-center gap-compact">
      <GlassPill label={backLabel} icon={arrowBack()} onPress={backOnce(back)} />
      {title ? (
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          className="flex-1 font-display text-section-lg text-foreground"
        >
          {title}
        </Text>
      ) : trailing ? (
        <View className="flex-1" />
      ) : null}
      {trailing}
    </View>
  );
}
