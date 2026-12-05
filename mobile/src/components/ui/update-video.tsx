import { useEvent, useEventListener } from 'expo';
import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useVideoPlayer, type VideoPlayer, VideoView } from 'expo-video';
import {
  type Ref,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { type DimensionValue, StyleSheet, View } from 'react-native';

import { UpdateVideoControls, type UpdateVideoWords } from '@/components/ui/update-video-controls';
import { allowRotationForVideo } from '@/hooks/use-orientation-lock';

export type { UpdateVideoWords } from '@/components/ui/update-video-controls';

/** What a parent can do with the video, for taps on the picture itself. */
export type UpdateVideoHandle = { toggle: () => void; isPlaying: () => boolean };

type UpdateVideoProps = {
  uri: string;
  /** A still shown until Play is tapped. Without one the video loads at once to show its first frame. */
  poster?: string;
  /** The length to show before the video has loaded. */
  seconds?: number;
  /** False when the item is swiped away: the video pauses. */
  active: boolean;
  width: DimensionValue;
  height: DimensionValue;
  words: UpdateVideoWords;
  /** On the update's own page: a bar to drag through the video. */
  withPositionBar?: boolean;
  /** Runs each time the video starts playing (to record who watched, decision 0034). */
  onPlay?: () => void;
  ref?: Ref<UpdateVideoHandle>;
};

/** Which video is playing, so starting one pauses any other (only one plays at a time). */
let nowPlaying: string | undefined;
const listeners = new Set<() => void>();
function setNowPlaying(id: string | undefined) {
  nowPlaying = id;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Plays only after a tap: the still is shown and nothing downloads before. Pauses when swiped
 * away, when the screen is left, or when another video starts.
 */
function useTapToPlay(
  uri: string,
  poster: string | undefined,
  active: boolean,
  fullScreen: boolean,
) {
  const id = useId();
  const focused = useIsFocused();
  const playingNow = useSyncExternalStore(subscribe, () => nowPlaying);
  const loaded = useRef(!poster);
  const [hasPlayed, setHasPlayed] = useState(false);
  const player = useVideoPlayer(poster ? null : uri, (created: VideoPlayer) => {
    created.loop = true;
    created.timeUpdateEventInterval = 0.25;
  });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  useEventListener(player, 'playingChange', ({ isPlaying: now }) => {
    if (now) setHasPlayed(true);
  });

  const mayPlay = active && focused && (playingNow === id || fullScreen);
  useEffect(() => {
    if (!mayPlay) player.pause();
  }, [mayPlay, player]);
  useEffect(() => () => (nowPlaying === id ? setNowPlaying(undefined) : undefined), [id]);

  const play = async () => {
    if (!loaded.current) {
      // Marked first so a quick second tap does not load it twice; a failed load is tried again next tap.
      loaded.current = true;
      try {
        await player.replaceAsync(uri);
      } catch {
        loaded.current = false;
        return;
      }
    }
    setNowPlaying(id);
    player.play();
  };
  const toggle = () => (isPlaying ? player.pause() : void play());
  return { player, isPlaying, hasPlayed, play, toggle };
}

/** Calls `onPlay` once each time playing starts (not on every frame while it plays). */
function usePlayStarted(isPlaying: boolean, onPlay: (() => void) | undefined) {
  const latest = useRef(onPlay);
  useEffect(() => {
    latest.current = onPlay;
  });
  useEffect(() => {
    if (isPlaying) latest.current?.();
  }, [isPlaying]);
}

/**
 * A trainer's update video (decision 0030): it never plays by itself, and sound is on until the
 * speaker mutes it. Full screen uses the phone's own player, which may turn sideways.
 */
export function UpdateVideo(props: UpdateVideoProps) {
  const {
    uri,
    poster,
    seconds,
    active,
    width,
    height,
    words,
    withPositionBar = false,
    onPlay,
    ref,
  } = props;
  const view = useRef<VideoView>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const { player, isPlaying, hasPlayed, play, toggle } = useTapToPlay(
    uri,
    poster,
    active,
    fullScreen,
  );
  useImperativeHandle(ref, () => ({ toggle, isPlaying: () => isPlaying }));
  usePlayStarted(isPlaying, onPlay);

  const openFullScreen = async () => {
    await play();
    await view.current?.enterFullscreen();
  };
  const onFullScreen = (open: boolean) => {
    setFullScreen(open);
    allowRotationForVideo(open);
  };

  return (
    <View style={{ width, height }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={words.video}
        style={styles.fill}
      >
        <VideoView
          ref={view}
          player={player}
          contentFit="cover"
          nativeControls={fullScreen}
          fullscreenOptions={{ enable: true }}
          onFullscreenEnter={() => onFullScreen(true)}
          onFullscreenExit={() => onFullScreen(false)}
          style={styles.fill}
        />
        {poster && !hasPlayed ? (
          <Image source={{ uri: poster }} contentFit="cover" style={styles.fill} />
        ) : null}
      </View>
      <UpdateVideoControls
        player={player}
        playing={isPlaying}
        seconds={seconds}
        words={words}
        withPositionBar={withPositionBar}
        onToggle={toggle}
        onFullScreen={() => void openFullScreen()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', width: '100%', height: '100%' },
});
