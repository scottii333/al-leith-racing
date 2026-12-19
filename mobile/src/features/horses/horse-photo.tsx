import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Logo } from '@/components/ui/logo';
import { palette, radius } from '@/constants/theme';
import { useWorkingPhoto } from '@/hooks/use-working-photo';
import { useTranslation } from '@/i18n';
import { horsePhoto, type StableHorse } from '@/lib/data/stable-horses';

import { type HorseCircle, horseLook, PHOTO_RING } from './horse-circles';

const COVER = require('../../assets/profile/cover.jpg');

type HorsePhotoProps = {
  horse: StableHorse;
  circle: HorseCircle;
  /** Only the horse's page: a photo fills the whole cover, as the canvas draws that page. */
  fillsCover?: boolean;
};

/**
 * Every horse card, tile and cover. It is the Al Leith swirl with a cream circle: the horse's photo
 * sits in the circle (the trainer's photo, else the newest win's), and with no photo, or one that
 * fails to load, the circle holds the logo, which has black parts that need a light background.
 */
export function HorsePhoto({ horse, circle, fillsCover = false }: HorsePhotoProps) {
  const { t } = useTranslation();
  const set = useWorkingPhoto(horse.photoUrl);
  const photo = horsePhoto({ ...horse, photoUrl: set.url });
  const look = horseLook(photo !== undefined, fillsCover);
  const alt = t(set.url ? 'horses.photoOf' : 'horses.photoAlt', { horse: horse.name });

  if (look === 'photo-fills') {
    return (
      <Image
        source={photo}
        onError={set.onError}
        alt={alt}
        contentFit="cover"
        transition={200}
        style={StyleSheet.absoluteFill}
      />
    );
  }
  const mark =
    look === 'photo-in-circle' ? (
      <Image
        source={photo}
        onError={set.onError}
        alt={alt}
        contentFit="cover"
        transition={200}
        style={styles.inCircle}
      />
    ) : (
      <Logo size={circle.logo} alt={t('horses.logoAlt', { horse: horse.name })} />
    );
  return <SwirlCover circle={circle} mark={mark} framed={look === 'photo-in-circle'} />;
}

type SwirlCoverProps = { circle: HorseCircle; mark: ReactNode; framed: boolean };

/** The brand swirl, plain, with the cream circle. Navy shows while the image loads. */
function SwirlCover({ circle, mark, framed }: SwirlCoverProps) {
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: palette.light['hero-ink'] }]}
      className={circle.top === undefined ? 'items-center justify-center' : 'items-center'}
    >
      <Image
        source={COVER}
        contentFit="cover"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
      />
      <View
        className="items-center justify-center overflow-hidden rounded-full bg-hero-logo-tile"
        style={{
          width: circle.size,
          height: circle.size,
          marginTop: circle.top,
          padding: framed ? PHOTO_RING : 0,
        }}
      >
        {mark}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inCircle: { width: '100%', height: '100%', borderRadius: radius.full },
});
