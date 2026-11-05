import { Image } from 'expo-image';

type LogoProps = {
  /** Width and height in points. */
  size: number;
  /** Already-translated description for screen readers. */
  alt: string;
};

/** The stable's logo (a copy of the website's). It has black parts, so use it on a light background. */
export function Logo({ size, alt }: LogoProps) {
  return (
    <Image
      source={require('../../assets/brand/leith-logo.png')}
      alt={alt}
      contentFit="contain"
      style={{ height: size, width: size }}
    />
  );
}
