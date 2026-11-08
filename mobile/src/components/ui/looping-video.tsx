import { useIsFocused } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { type DimensionValue, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

type LoopingVideoProps = {
  uri: string;
  /** Plays only while this is the item showing; otherwise it waits on its current frame. */
  active: boolean;
  label: string;
  width: DimensionValue;
  height: DimensionValue;
};

/**
 * A silent, looping video, as in a social feed. It pauses when the screen is left. With Reduce
 * Motion it does not play by itself: the phone's own play button is shown instead.
 */
export function LoopingVideo({ uri, active, label, width, height }: LoopingVideoProps) {
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const player = useVideoPlayer(uri, (created) => {
    created.loop = true;
    created.muted = true;
  });
  const playing = active && focused && !reduceMotion;

  useEffect(() => {
    if (playing) player.play();
    else player.pause();
  }, [playing, player]);

  return (
    <View
      accessible={!reduceMotion}
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ width, height }}
    >
      <VideoView
        player={player}
        contentFit="cover"
        nativeControls={reduceMotion}
        style={{ width: '100%', height: '100%' }}
      />
    </View>
  );
}
