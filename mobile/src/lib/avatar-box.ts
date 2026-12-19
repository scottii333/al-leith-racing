// The canvas draws the logo about 60% of the circle: 19 in 32, 34 in 56.
const LOGO_SHARE = 0.6;

type AvatarSize = { size: number; height?: number } | { size: '100%'; height: number };

/** The height, the corner radius and the logo's size of an avatar, from the sizes a screen gives. */
export function avatarBox(shape: AvatarSize & { corner?: number }) {
  const { size } = shape;
  const height = shape.height ?? (size === '100%' ? 0 : size);
  const corner = shape.corner ?? (size === '100%' ? 0 : size / 2);
  const shortSide = size === '100%' ? height : Math.min(size, height);
  return { height, corner, logo: Math.round(shortSide * LOGO_SHARE) };
}

export type { AvatarSize };
