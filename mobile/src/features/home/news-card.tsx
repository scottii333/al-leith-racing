import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { radius } from '@/constants/theme';
import { FADE_AT_BOTTOM } from '@/features/home/photo-fade';
import { useTheme } from '@/hooks/use-theme';

type NewsCardProps = {
  photo: ImageSource;
  /** Already-translated description of the photo for screen readers. */
  alt: string;
  title: string;
  /** Small labels in the top corner, such as the kind of story and its date. */
  chips: readonly string[];
  width: number;
};

/** One news story in the swipe row: the photo, small labels at the top and the headline at the bottom. */
export function NewsCard({ photo, alt, title, chips, width }: NewsCardProps) {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={[title, ...chips].join('. ')}
      style={{
        width,
        aspectRatio: 4 / 3,
        borderRadius: radius.xl,
        backgroundColor: theme.border,
        overflow: 'hidden',
      }}
    >
      {/* Style, not className: the image component does not read classes. */}
      <Image
        source={photo}
        alt={alt}
        contentFit="cover"
        transition={200}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE_AT_BOTTOM }]}
      />
      <View className="flex-1 justify-between p-md">
        <View className="flex-row flex-wrap gap-sm">
          {chips.map((chip) => (
            <View key={chip} className="rounded-full bg-background px-md py-xs">
              <Text className="text-caption text-foreground" numberOfLines={1}>
                {chip}
              </Text>
            </View>
          ))}
        </View>
        <Text className="text-heading text-hero-text" numberOfLines={2}>
          {title}
        </Text>
      </View>
    </View>
  );
}
