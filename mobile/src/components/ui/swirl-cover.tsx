import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Logo } from '@/components/ui/logo';
import { palette } from '@/constants/theme';

const COVER = require('../../assets/profile/cover.jpg');

type SwirlCoverProps = {
  /** The cream circle and the logo's size in it; without `top` it sits in the middle. Left out, the swirl shows alone. */
  circle?: { size: number; logo: number; top?: number };
  /** The cream ring around a photo in the circle. */
  ring?: number;
  /** What the circle holds in place of the logo. */
  children?: ReactNode;
};

/** The Al Leith swirl filling its box: what stands where a card has no picture. Navy shows while it loads. */
export function SwirlCover({ circle, ring = 0, children }: SwirlCoverProps) {
  const centred = circle !== undefined && circle.top === undefined;
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: palette.light['hero-ink'] }]}
      className={centred ? 'items-center justify-center' : 'items-center'}
    >
      <Image
        source={COVER}
        contentFit="cover"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
      />
      {circle ? (
        <View
          className="items-center justify-center overflow-hidden rounded-full bg-hero-logo-tile"
          style={{
            width: circle.size,
            height: circle.size,
            marginTop: circle.top,
            padding: ring,
          }}
        >
          {children ?? <Logo size={circle.logo} alt="" />}
        </View>
      ) : null}
    </View>
  );
}
