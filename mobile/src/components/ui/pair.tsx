import type { ReactNode } from 'react';
import { View } from 'react-native';

/** Two boxes side by side with the same width, as on the canvas forms (Year and Sex, Sire and Dam). */
export function Pair({ children }: { children: [ReactNode, ReactNode] }) {
  return (
    <View className="flex-row items-start gap-md">
      <View className="flex-1">{children[0]}</View>
      <View className="flex-1">{children[1]}</View>
    </View>
  );
}
