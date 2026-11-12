import { Pressable, ScrollView, Text } from 'react-native';

export type Chip = { key: string; label: string; selected: boolean };

type ChoiceChipsProps = {
  chips: readonly Chip[];
  onPress: (key: string) => void;
  /** What a screen reader calls the row. */
  label: string;
  /** The page's side gap, so the first chip lines up with the content. */
  edge: number;
};

/** A row of round quick-choice chips that scrolls sideways. The chosen ones are dark. */
export function ChoiceChips({ chips, onPress, label, edge }: ChoiceChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={label}
      contentContainerClassName="gap-sm"
      contentContainerStyle={{ paddingHorizontal: edge }}
    >
      {chips.map((chip) => (
        <Pressable
          key={chip.key}
          accessibilityRole="button"
          accessibilityState={{ selected: chip.selected }}
          onPress={() => onPress(chip.key)}
          className={`min-h-touch justify-center rounded-full px-md active:opacity-70 ${chip.selected ? 'bg-foreground' : 'border border-hairline bg-surface'}`}
        >
          <Text
            numberOfLines={1}
            className={`text-label ${chip.selected ? 'text-background' : 'text-foreground'}`}
          >
            {chip.label}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
