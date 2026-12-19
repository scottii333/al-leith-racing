import { Pressable, Text, View } from 'react-native';

type ChoiceChipsProps<T extends string> = {
  /** What a screen reader calls the group, for example "Show" or "Role". */
  label: string;
  choices: readonly T[];
  value: T;
  wordOf: (choice: T) => string;
  onChange: (choice: T) => void;
  /** `filter` is the flat list filter (Members); `choice` is a form answer with an edge (Role). */
  look?: 'filter' | 'choice';
};

const CHOSEN = { filter: 'bg-foreground', choice: 'bg-primary' } as const;
const CHOSEN_WORDS = { filter: 'text-background', choice: 'text-on-primary' } as const;
const OTHER = { filter: 'bg-surface', choice: 'border border-hairline bg-surface' } as const;

/** A row of round chips where one is chosen; the edge and the chosen colour follow the canvas. */
export function ChoiceChips<T extends string>({
  label,
  choices,
  value,
  wordOf,
  onChange,
  look = 'filter',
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
            className={`min-h-touch justify-center rounded-full px-md active:opacity-70 ${on ? CHOSEN[look] : OTHER[look]}`}
          >
            <Text className={`text-label ${on ? CHOSEN_WORDS[look] : 'text-foreground'}`}>
              {wordOf(choice)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
