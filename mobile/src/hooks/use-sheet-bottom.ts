import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/constants/theme';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';

/**
 * Space under the last box of a form that slides up. On Android the floating menu stays on top of
 * these forms, so the end must scroll clear of it.
 */
export function useSheetBottom(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, useTabBarSpace()) + spacing.xl;
}
