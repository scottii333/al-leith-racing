import { Image } from 'expo-image';

import { photoCacheKey } from '@/lib/photo-url';

type AvatarPhotoProps = {
  url: string;
  width: number | '100%';
  height: number | '100%';
  corner: number;
  onError: () => void;
};

/**
 * A person's photo in a box. It is saved on the phone under the picture's name, not the whole link,
 * because the link is signed again every hour while the picture stays the same.
 */
export function AvatarPhoto({ url, width, height, corner, onError }: AvatarPhotoProps) {
  return (
    <Image
      source={{ uri: url, cacheKey: photoCacheKey(url) }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      contentFit="cover"
      transition={150}
      onError={onError}
      style={{ width, height, borderRadius: corner }}
    />
  );
}
