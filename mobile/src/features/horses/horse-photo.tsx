import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { Logo } from '@/components/ui/logo';
import { SwirlCover } from '@/components/ui/swirl-cover';
import { radius } from '@/constants/theme';
import { useWorkingPhoto } from '@/hooks/use-working-photo';
import { useTranslation } from '@/i18n';
import { horsePhoto, type StableHorse } from '@/lib/data/stable-horses';

import { type HorseCircle, horseLook, PHOTO_RING } from './horse-circles';

type HorsePhotoProps = {
  horse: StableHorse;
  circle: HorseCircle;
  /** Only the horse's page: a photo fills the whole cover, as the canvas draws that page. */
  fillsCover?: boolean;
};

/**
 * Every horse card, tile and cover. It is the Al Leith swirl with a cream circle: the horse's photo
 * sits in the circle (the trainer's photo, else a win's), and with no photo, or one that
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
  return (
    <SwirlCover circle={circle} ring={look === 'photo-in-circle' ? PHOTO_RING : 0}>
      {mark}
    </SwirlCover>
  );
}

const styles = StyleSheet.create({
  inCircle: { width: '100%', height: '100%', borderRadius: radius.full },
});
