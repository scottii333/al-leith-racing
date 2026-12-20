import { Pressable, Text, useWindowDimensions, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import type { ReportFact } from '@/features/wins/report-facts';
import { useOpenScreen } from '@/hooks/use-open-screen';

/** From this text size up, a half-width box is too narrow for a long label like "Racecourse". */
const ONE_COLUMN_FROM = 1.5;

/** The facts as a two-column grid of labelled boxes, one column at large text. The trainer's name opens their details sheet. */
export function FactsGrid({ facts }: { facts: ReportFact[] }) {
  const openScreen = useOpenScreen();
  const single = useWindowDimensions().fontScale >= ONE_COLUMN_FROM;

  return (
    <View className="flex-row flex-wrap overflow-hidden rounded-xl border border-hairline bg-surface">
      {facts.map((fact, index) => {
        const body = (
          <>
            <Eyebrow spacing="wider" className="text-eyebrow text-muted">
              {fact.label}
            </Eyebrow>
            <Text className={`text-label ${fact.trainerKey ? 'text-primary' : 'text-foreground'}`}>
              {fact.value}
            </Text>
          </>
        );
        const box = `min-h-touch ${single ? 'w-full' : 'w-1/2'} gap-xs border-hairline p-md`;
        // Thin lines between boxes: after the first of each pair, and under every row but the last.
        const lines = single
          ? { borderEndWidth: 0, borderBottomWidth: index < facts.length - 1 ? 1 : 0 }
          : {
              borderEndWidth: index % 2 === 0 ? 1 : 0,
              borderBottomWidth: index < facts.length - 2 + (facts.length % 2) ? 1 : 0,
            };
        const { trainerKey } = fact;
        // One clear name per box, so iPhone and Android read the same "Racecourse, Marseille".
        const label = `${fact.label}, ${fact.value}`;
        return trainerKey ? (
          <Pressable
            key={fact.label}
            accessibilityRole="link"
            accessibilityLabel={label}
            onPress={() => openScreen({ pathname: '/trainer/[key]', params: { key: trainerKey } })}
            className={`${box} active:opacity-70`}
            style={lines}
          >
            {body}
          </Pressable>
        ) : (
          <View
            key={fact.label}
            accessible
            accessibilityLabel={label}
            className={box}
            style={lines}
          >
            {body}
          </View>
        );
      })}
    </View>
  );
}
