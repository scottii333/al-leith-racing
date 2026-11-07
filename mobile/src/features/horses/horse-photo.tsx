import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Logo } from '@/components/ui/logo';
import { useTranslation } from '@/i18n';
import { horsePhoto, type StableHorse } from '@/lib/data/stable-horses';

type HorsePhotoProps = {
  horse: StableHorse;
  logoSize: number;
  /** Room kept free at the bottom (for a bar over the photo), so the logo is never covered. */
  bottomSpace?: number;
};

/**
 * Fills its box with the horse's newest win photo. With no photo yet it shows the Al Leith logo
 * on a cream circle, because the logo has black parts that disappear on a dark page.
 */
export function HorsePhoto({ horse, logoSize, bottomSpace = 0 }: HorsePhotoProps) {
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
  return (
    <View
      style={[StyleSheet.absoluteFill, { paddingBottom: bottomSpace }]}
      className="items-center justify-center bg-tint"
    >
      <View className="rounded-full bg-hero-logo-tile p-md">
        <Logo size={logoSize} alt={t('horses.logoAlt', { horse: horse.name })} />
      </View>
    </View>
  );
}
