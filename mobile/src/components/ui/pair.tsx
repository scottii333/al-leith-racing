import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { fitsTwoToARow } from '@/components/ui/pair-fit';
import { useTranslation } from '@/i18n';

/**
 * Two short boxes side by side, as on the canvas forms (Year and Sex, Date and Level). They go one
 * per row when the phone is narrow or the text large (`fitsTwoToARow`), so use it for short words only.
 */
export function Pair({ children }: { children: [ReactNode, ReactNode] }) {
  const { fontScale, width } = useWindowDimensions();
  const { language } = useTranslation();
  if (!fitsTwoToARow({ fontScale, width, arabic: language === 'ar' }))
    return (
      <>
        {children[0]}
        {children[1]}
      </>
    );
  return (
    <View className="flex-row items-start gap-md">
      <View className="flex-1">{children[0]}</View>
      <View className="flex-1">{children[1]}</View>
    </View>
  );
}
