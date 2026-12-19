import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Logo } from '@/components/ui/logo';
import { palette } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import { horsePhoto, type StableHorse } from '@/lib/data/stable-horses';

const COVER = require('../../assets/profile/cover.jpg');

type HorsePhotoProps = {
  horse: StableHorse;
  logoSize: number;
  /** Room kept free at the bottom (for a bar over the photo), so the logo is never covered. */
  bottomSpace?: number;
  /** With no photo: the Al Leith swirl behind a logo circle of this size, this far from the top. */
  swirl?: { circle: number; top: number };
};

/**
 * Fills its box with the horse's newest win photo. With no photo yet it shows the Al Leith logo
 * on a cream circle, because the logo has black parts that disappear on a dark page.
 */
export function HorsePhoto({ horse, logoSize, bottomSpace = 0, swirl }: HorsePhotoProps) {
  const { t } = useTranslation();
  const photo = horsePhoto(horse);

  if (photo) {
    return (
      <Image
        source={photo}
        alt={t('horses.photoAlt', { horse: horse.name })}
        contentFit="cover"
        transition={200}
        style={StyleSheet.absoluteFill}
      />
    );
  }
  const logo = <Logo size={logoSize} alt={t('horses.logoAlt', { horse: horse.name })} />;
  if (swirl) {
    return <SwirlCover circle={swirl.circle} top={swirl.top} logo={logo} />;
  }
  return (
    <View
      style={[StyleSheet.absoluteFill, { paddingBottom: bottomSpace }]}
      className="items-center justify-center bg-tint"
    >
      <View className="rounded-full bg-hero-logo-tile p-md">{logo}</View>
    </View>
  );
}

type SwirlCoverProps = { circle: number; top: number; logo: ReactNode };

/** The brand swirl, plain, with the logo circle near the top. Navy shows while the image loads. */
function SwirlCover({ circle, top, logo }: SwirlCoverProps) {
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: palette.light['hero-ink'] }]}
      className="items-center"
    >
      <Image
        source={COVER}
        contentFit="cover"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
      />
      <View
        className="items-center justify-center rounded-full bg-hero-logo-tile"
        style={{ width: circle, height: circle, marginTop: top }}
      >
        {logo}
      </View>
    </View>
  );
}
