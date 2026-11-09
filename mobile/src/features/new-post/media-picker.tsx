import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Alert, Pressable, Text, View } from 'react-native';

import { UpdateVideo } from '@/components/ui/update-video';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useVideoWords } from '@/features/post/video-words';
import { useTranslation } from '@/i18n';
import { type PickedMedia, pickMedia } from '@/lib/pick-photo';

/** The most photos and videos in one post, as on Instagram. */
export const MEDIA_MAX = 10;
const THUMB = size.thumb;

type MediaPickerProps = {
  media: readonly PickedMedia[];
  onChange: (media: PickedMedia[]) => void;
  previewHeight: number;
};

/** The chosen photos and videos: a big preview of the first, small ones to remove, and Add. */
export function MediaPicker({ media, onChange, previewHeight }: MediaPickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const add = async () => {
    try {
      const checks = await pickMedia(MEDIA_MAX - media.length);
      if (!checks) return;
      const good = checks.flatMap((check) => (check.ok ? [check.media] : []));
      const problem = checks.find((check) => !check.ok);
      onChange([...media, ...good].slice(0, MEDIA_MAX));
      if (problem && !problem.ok) Alert.alert(t(`newPost.${problem.problem}`));
    } catch {
      Alert.alert(t('newPost.pickFailed'));
    }
  };
  const first = media[0];

  if (!first) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('newPost.addMedia')}
        onPress={() => void add()}
        className="items-center justify-center gap-sm rounded-card border border-dashed border-border bg-tint active:opacity-70"
        style={{ height: previewHeight }}
      >
        <AddIcon />
        <Text className="text-label text-foreground">{t('newPost.addMedia')}</Text>
      </Pressable>
    );
  }
  return (
    <View className="gap-sm">
      <View className="overflow-hidden rounded-card bg-tint" style={{ height: previewHeight }}>
        <MediaTile item={first} size={undefined} />
      </View>
      <View className="flex-row flex-wrap gap-sm">
        {media.map((item, index) => (
          <Pressable
            key={item.uri}
            accessibilityRole="button"
            accessibilityLabel={t('newPost.remove')}
            onPress={() => onChange(media.filter((_, at) => at !== index))}
            className="overflow-hidden rounded-lg active:opacity-70"
            style={{ width: THUMB, height: THUMB }}
          >
            <MediaTile item={item} size={THUMB} />
            <View className="absolute end-0 top-0 p-xs">
              <View className="rounded-full bg-hero-scrim p-hair">
                <SymbolView
                  name={{ ios: 'xmark', android: 'close' }}
                  size={10}
                  weight="bold"
                  tintColor={theme['hero-text']}
                />
              </View>
            </View>
          </Pressable>
        ))}
        {media.length < MEDIA_MAX ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('newPost.addMore')}
            onPress={() => void add()}
            className="items-center justify-center rounded-lg border border-dashed border-border active:opacity-70"
            style={{ width: THUMB, height: THUMB }}
          >
            <AddIcon />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** A photo, the playing video (big preview), or a dark square with a play mark (small squares). */
function MediaTile({ item, size: side }: { item: PickedMedia; size: number | undefined }) {
  const { t } = useTranslation();
  const words = useVideoWords();
  const theme = useTheme();
  const box = side
    ? { width: side, height: side }
    : { width: '100%' as const, height: '100%' as const };
  if (item.kind === 'photo') {
    return <Image source={{ uri: item.uri }} contentFit="cover" style={box} />;
  }
  // The big preview plays the video itself; the small squares show a play mark.
  if (!side) {
    return (
      <UpdateVideo uri={item.uri} active width={box.width} height={box.height} words={words} />
    );
  }
  return (
    <View
      accessibilityLabel={t('newPost.video')}
      className="items-center justify-center bg-hero-scrim"
      style={box}
    >
      <SymbolView
        name={{ ios: 'play.fill', android: 'play_arrow' }}
        size={side ? 18 : 40}
        tintColor={theme['hero-text']}
      />
    </View>
  );
}

function AddIcon() {
  const theme = useTheme();
  return (
    <SymbolView
      name={{ ios: 'plus', android: 'add' }}
      size={22}
      weight="semibold"
      tintColor={theme.foreground}
    />
  );
}
