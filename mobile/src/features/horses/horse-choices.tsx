import { Pressable, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';

type ChoicesProps<T extends string> = {
  label: string;
  choices: readonly T[];
  value?: T;
  wordOf: (choice: T) => string;
  onChange: (choice: T | undefined) => void;
};

/** One choice from a few, as round chips. Optional: tapping the chosen one again clears it. */
export function Choices<T extends string>({
  label,
  choices,
  value,
  wordOf,
  onChange,
}: ChoicesProps<T>) {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="gap-sm">
      <Text className="text-label text-foreground">
        {label} <Text className="text-muted">{t('addHorse.optional')}</Text>
      </Text>
      <View className="flex-row flex-wrap gap-sm">
        {choices.map((choice) => {
          const on = choice === value;
          return (
            <Pressable
              key={choice}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onChange(on ? undefined : choice)}
              className={`min-h-touch justify-center rounded-full px-md active:opacity-70 ${on ? 'bg-foreground' : 'border border-hairline bg-surface'}`}
            >
              <Text className={`text-label ${on ? 'text-background' : 'text-foreground'}`}>
                {wordOf(choice)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
