import { useEvent } from 'expo';
import type { VideoPlayer } from 'expo-video';
import { useState } from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { palette, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { knownLength, playedShare, videoTime } from '@/lib/format-clock';

/** Words for the buttons, already translated by the caller. */
export type UpdateVideoWords = {
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  fullScreen: string;
  /** Spoken for the video itself, for example "Video about Ezz Al Leith". */
  video: string;
  /** Spoken for the bar on the update's page. */
  position: string;
};

const BIG = 64;
const SMALL = 36;
// The same dark see-through shade over a photo as elsewhere, so the white marks stay readable.
const SHADE = withAlpha(palette.dark['hero-scrim'], 0.55);
const TRACK = withAlpha(palette.dark['hero-text'], 0.3);
const SOUND_ON: IconName = 'speaker-on';
const SOUND_OFF: IconName = 'speaker-off';

// The player's settings are changed through its own properties; kept here, outside any component.
function setMuted(player: VideoPlayer, muted: boolean) {
  player.muted = muted;
}
function seek(player: VideoPlayer, seconds: number) {
  player.currentTime = seconds;
}

type ControlsProps = {
  player: VideoPlayer;
  playing: boolean;
  seconds?: number;
  words: UpdateVideoWords;
  withPositionBar: boolean;
  onToggle: () => void;
  onFullScreen: () => void;
};

/** Play in the middle, sound and full screen in the corner, the time and how far it has played. */
export function UpdateVideoControls(props: ControlsProps) {
  const { player, playing, seconds, words, withPositionBar, onToggle, onFullScreen } = props;
  const { currentTime } = useEvent(player, 'timeUpdate', {
    currentTime: player.currentTime,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });
  // The player gives its length only once the video has loaded, and this draws the time again then.
  const loaded = useEvent(player, 'sourceLoad');
  const total = knownLength(player.duration, seconds, loaded?.duration);
  const started = currentTime > 0 || playing;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {playing ? null : <PlayButton label={words.play} onPress={onToggle} />}
      <View className="absolute end-0 top-0 flex-row gap-xs p-compact">
        {started ? <SoundButton player={player} words={words} /> : null}
        <CornerButton label={words.fullScreen} icon="expand" onPress={onFullScreen} />
      </View>
      <TimeChip current={currentTime} total={total} started={started} />
      {withPositionBar ? (
        <PositionBar player={player} current={currentTime} total={total} label={words.position} />
      ) : started ? (
        <View pointerEvents="none" className="absolute inset-x-0 bottom-0">
          <Track share={playedShare(currentTime, total)} />
        </View>
      ) : null}
    </View>
  );
}

/** The same marks before anything has loaded, so a feed full of videos needs no player until a tap. */
export function IdleVideoControls(props: {
  seconds?: number;
  words: UpdateVideoWords;
  onPlay: () => void;
  onFullScreen: () => void;
}) {
  const { seconds, words, onPlay, onFullScreen } = props;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <PlayButton label={words.play} onPress={onPlay} />
      <View className="absolute end-0 top-0 flex-row gap-xs p-compact">
        <CornerButton label={words.fullScreen} icon="expand" onPress={onFullScreen} />
      </View>
      <TimeChip current={0} total={seconds ?? 0} started={false} />
    </View>
  );
}

function PlayButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.center]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        className="active:opacity-80 items-center justify-center rounded-full bg-hero-logo-tile"
        style={{ width: BIG, height: BIG }}
      >
        <Icon name="play" size={28} color={theme.primary} filled />
      </Pressable>
    </View>
  );
}

function SoundButton({ player, words }: { player: VideoPlayer; words: UpdateVideoWords }) {
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted });
  return (
    <CornerButton
      label={muted ? words.unmute : words.mute}
      icon={muted ? SOUND_OFF : SOUND_ON}
      onPress={() => setMuted(player, !muted)}
    />
  );
}

function CornerButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      className="items-center justify-center rounded-full active:opacity-70"
      style={{ width: SMALL, height: SMALL, backgroundColor: SHADE }}
    >
      <Icon name={icon} size={15} color={theme['hero-text']} />
    </Pressable>
  );
}

function TimeChip({
  current,
  total,
  started,
}: {
  current: number;
  total: number;
  started: boolean;
}) {
  const time = videoTime(current, total, started);
  if (!time) return null;
  return (
    <View pointerEvents="none" className="absolute bottom-0 end-0 p-compact">
      <View className="rounded-sm px-sm py-hair" style={{ backgroundColor: SHADE }}>
        <Text className="text-caption text-hero-text" style={{ fontVariant: ['tabular-nums'] }}>
          {time}
        </Text>
      </View>
    </View>
  );
}

function Track({ share }: { share: number }) {
  return (
    <View className="h-xs" style={{ backgroundColor: TRACK }}>
      <View className="h-full bg-hero-text" style={{ width: `${share * 100}%` }} />
    </View>
  );
}

type PositionBarProps = { player: VideoPlayer; current: number; total: number; label: string };

/** Drag or tap along the bar to jump in the video; screen readers move 5 seconds at a time. */
function PositionBar({ player, current, total, label }: PositionBarProps) {
  const [barWidth, setBarWidth] = useState(0);
  const seekTo = (x: number) => {
    // The bar fills from the right in Arabic, but a touch is always measured from the left.
    const fromStart = I18nManager.isRTL ? barWidth - x : x;
    if (barWidth > 0 && total > 0) seek(player, playedShare(fromStart, barWidth) * total);
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: videoTime(current, total, true) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        player.seekBy(event.nativeEvent.actionName === 'increment' ? 5 : -5)
      }
      onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(event) => seekTo(event.nativeEvent.locationX)}
      onResponderMove={(event) => seekTo(event.nativeEvent.locationX)}
      className="absolute inset-x-0 bottom-0 min-h-touch justify-end"
    >
      <Track share={playedShare(current, total)} />
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
