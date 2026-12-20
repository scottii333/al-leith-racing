import { I18nManager, Text, type TextProps } from 'react-native';

import { type EyebrowSpacing, eyebrowClasses } from './eyebrow-look';

type EyebrowProps = TextProps & {
  /** How far apart the capital letters sit in English. Arabic ignores it. */
  spacing?: EyebrowSpacing;
};

/** A small label above content: capitals with wide spacing in English, plain joined letters in Arabic. */
export function Eyebrow({ spacing = 'widest', className, ...rest }: EyebrowProps) {
  const look = eyebrowClasses(spacing, I18nManager.isRTL);
  return <Text {...rest} className={`${look} ${className ?? ''}`} />;
}
