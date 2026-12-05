import { Pressable, Text, View } from 'react-native';

type ChoiceChipsProps<T extends string> = {
  /** What a screen reader calls the group, for example "Show" or "Role". */
  label: string;
  choices: readonly T[];
  value: T;
  wordOf: (choice: T) => string;
  onChange: (choice: T) => void;
};

/** A row of round chips where one is chosen, like the Search filters. */
export function ChoiceChips<T extends string>({
  label,
  choices,
  value,
  wordOf,
  onChange,
}: ChoiceChipsProps<T>) {
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="radiogroup"
      className="flex-row flex-wrap gap-sm"
    >
      {choices.map((choice) => {
        const on = choice === value;
        return (
          <Pressable
            key={choice}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(choice)}
            className={`min-h-touch justify-center rounded-full px-md active:opacity-70 ${on ? 'bg-foreground' : 'border border-hairline bg-surface'}`}
          >
            <Text className={`text-label ${on ? 'text-background' : 'text-foreground'}`}>
              {wordOf(choice)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
