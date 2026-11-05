import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { radius } from '@/constants/theme';
import { FADE_AT_BOTTOM, LABEL_BACKGROUND } from '@/features/home/photo-fade';
import { useTheme } from '@/hooks/use-theme';

type StoryCardProps = {
  photo: ImageSource;
  /** Already-translated description of the photo for screen readers. */
  alt: string;
  title: string;
  /** Small labels under the title, such as the kind of story and its date. */
  chips: readonly string[];
  /** How many lines the title may use. */
  titleLines?: number;
};

/** A big rounded photo with its title and small labels on top of it. */
export function StoryCard({ photo, alt, title, chips, titleLines = 2 }: StoryCardProps) {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={[title, ...chips].join('. ')}
      style={{
        width: '100%',
        aspectRatio: 3 / 2,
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
      <View className="flex-1 justify-end gap-sm p-md">
        <Text className="text-heading text-hero-text" numberOfLines={titleLines}>
          {title}
        </Text>
        <View className="flex-row flex-wrap gap-sm">
          {chips.map((chip) => (
            <View
              key={chip}
              className="rounded-full px-md py-xs"
              style={{ backgroundColor: LABEL_BACKGROUND }}
            >
              <Text className="text-caption text-hero-text" numberOfLines={1}>
                {chip}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
