import { Image } from 'expo-image';
import { Alert, Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { UpdateVideo } from '@/components/ui/update-video';
import { size } from '@/constants/theme';
import { NoMedia } from '@/features/post/no-media';
import { useVideoWords } from '@/features/post/video-words';
import { usePressOnce } from '@/hooks/use-press-once';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { formatNumber } from '@/lib/format-number';
import { type EditMedia, isKept, someNotLoaded } from '@/lib/edit-update';
import { mergeMedia, pickMedia } from '@/lib/pick-photo';

/** The most photos and videos in one update. */
const MEDIA_MAX = 5;
const THUMB = size.thumb;

type MediaPickerProps = {
  media: readonly EditMedia[];
  onChange: (media: EditMedia[]) => void;
  previewHeight: number;
};

/**
 * The chosen photos and videos: a big preview of the first, small ones to remove, Add, and how many.
 * Edit update shows the files the update already holds in the same row.
 */
export function MediaPicker({ media, onChange, previewHeight }: MediaPickerProps) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const add = async () => {
    try {
      const checks = await pickMedia(MEDIA_MAX - media.length);
      if (!checks) return;
      const good = checks.flatMap((check) => (check.ok ? [check.media] : []));
      const problem = checks.find((check) => !check.ok);
      onChange(mergeMedia<EditMedia>(media, good, MEDIA_MAX));
      if (problem && !problem.ok) Alert.alert(t(`newPost.${problem.problem}`));
    } catch {
      Alert.alert(t('newPost.pickFailed'));
    }
  };
  // The picker only opens once, even if Add is tapped twice.
  const { press: openPicker } = usePressOnce(add);
  const first = media[0];

  if (!first) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('newPost.addMedia')}
        onPress={openPicker}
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
            key={isKept(item) ? item.id : item.uri}
            accessibilityRole="button"
            accessibilityLabel={t('newPost.remove')}
            accessibilityValue={item.uri ? undefined : { text: t('newPost.notLoaded') }}
            onPress={() => onChange(media.filter((_, at) => at !== index))}
            className="overflow-hidden rounded-lg active:opacity-70"
            style={{ width: THUMB, height: THUMB }}
          >
            <MediaTile item={item} size={THUMB} />
            <View className="absolute end-0 top-0 p-xs">
              <View className="rounded-full bg-hero-scrim p-hair">
                <Icon name="close" size={10} color={theme['hero-text']} />
              </View>
            </View>
          </Pressable>
        ))}
        {media.length < MEDIA_MAX ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('newPost.addMore')}
            onPress={openPicker}
            className="items-center justify-center rounded-lg border border-dashed border-border active:opacity-70"
            style={{ width: THUMB, height: THUMB }}
          >
            <AddIcon />
          </Pressable>
        ) : null}
      </View>
      <Text className="text-caption text-muted">
        {t('newPost.count', {
          count: formatNumber(media.length, language),
          max: formatNumber(MEDIA_MAX, language),
        })}
      </Text>
      {someNotLoaded(media) ? (
        <Text className="text-caption text-muted">{t('editUpdate.notLoadedNote')}</Text>
      ) : null}
    </View>
  );
}

/** The big preview plays a video or shows a photo; small squares show the photo or a play mark. */
function MediaTile({ item, size: side }: { item: EditMedia; size: number | undefined }) {
  const { t } = useTranslation();
  const words = useVideoWords();
  const theme = useTheme();
  const box = side
    ? { width: side, height: side }
    : { width: '100%' as const, height: '100%' as const };
  // A file that cannot load keeps its place, so the trainer sees it is still in the update.
  if (!item.uri) {
    const label = side ? undefined : t('newPost.notLoaded');
    return <NoMedia {...box} iconSize={side ? 22 : THUMB} label={label} />;
  }
  if (item.kind === 'photo') {
    return (
      <Image
        source={{ uri: item.uri }}
        accessibilityLabel={t('newPost.photo')}
        contentFit="cover"
        style={box}
      />
    );
  }
  if (!side) {
    // The key starts afresh when another file becomes the first, so it never shows the last one's time.
    return (
      <UpdateVideo
        key={item.uri}
        uri={item.uri}
        seconds={item.seconds}
        active
        width={box.width}
        height={box.height}
        words={words}
      />
    );
  }
  // A video the update already holds shows its still behind the play mark.
  const poster = 'poster' in item ? item.poster : undefined;
  return (
    <View
      accessibilityLabel={t('newPost.video')}
      className="items-center justify-center bg-hero-scrim"
      style={box}
    >
      {poster ? (
        <Image
          source={{ uri: poster }}
          contentFit="cover"
          style={[box, { position: 'absolute' }]}
        />
      ) : null}
      <Icon name="play" size={18} color={theme['hero-text']} filled />
    </View>
  );
}

function AddIcon() {
  const theme = useTheme();
  return <Icon name="plus" size={22} color={theme.foreground} />;
}
