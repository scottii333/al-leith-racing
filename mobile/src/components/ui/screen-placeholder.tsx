import type { ReactNode } from 'react';
import { ScrollView, Text } from 'react-native';

type ScreenPlaceholderProps = {
  title: string;
  /** Already-translated line under the title, for example "Coming soon". */
  message: string;
  /** Anything extra to show under the message, such as a link. */
  children?: ReactNode;
};

/** A temporary page for a tab that is not designed yet. Replace it when the real screen is built. */
export function ScreenPlaceholder({ title, message, children }: ScreenPlaceholderProps) {
  return (
    <ScrollView
      className="bg-background"
      contentContainerClassName="flex-grow items-center justify-center gap-sm p-lg"
    >
      <Text accessibilityRole="header" className="text-label text-foreground">
        {title}
      </Text>
      <Text className="text-body text-muted">{message}</Text>
      {children}
    </ScrollView>
  );
}
