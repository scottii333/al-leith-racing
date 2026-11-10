import { Text } from 'react-native';

/**
 * Each country's flag, using the phone's own flag emoji (Unicode regional indicators), so no
 * images are needed. The keys match `countries` in the message files.
 */
const FLAGS = {
  libya: '🇱🇾',
  uae: '🇦🇪',
  uk: '🇬🇧',
  france: '🇫🇷',
  morocco: '🇲🇦',
} as const;

export type FlagCountry = keyof typeof FLAGS;

/** A country's flag. Hidden from screen readers, because the country's name sits next to it. */
export function CountryFlag({ country }: { country: FlagCountry }) {
  return (
    <Text accessibilityElementsHidden importantForAccessibility="no" className="text-caption">
      {FLAGS[country]}
    </Text>
  );
}
