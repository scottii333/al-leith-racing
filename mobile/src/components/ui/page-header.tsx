import { type Href, useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { arrowBack } from '@/components/ui/arrow-icons';
import { GlassPill } from '@/components/ui/glass-pill';

type PageHeaderProps = {
  title: string;
  /** Spoken by a screen reader for the Back button, already translated. */
  backLabel: string;
} & (
  | {
      /** Where Back goes when nothing is behind this page (it was opened from a link). */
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
export function PageHeader({ title, backLabel, ...target }: PageHeaderProps) {
  const router = useRouter();
  const back = () => {
    // Goes back to that page if it is behind this one, otherwise puts it in this page's place.
    if (target.backTo !== undefined) router.dismissTo(target.backTo);
    else if (router.canGoBack()) router.back();
    else router.replace(target.fallback);
  };
  return (
    <View className="flex-row items-center gap-compact">
      <GlassPill label={backLabel} icon={arrowBack()} onPress={back} />
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        className="flex-1 font-display text-section-lg text-foreground"
      >
        {title}
      </Text>
    </View>
  );
}
