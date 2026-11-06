import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import type { ReportFact } from '@/features/win-report/report-facts';

/** The facts as a two-column grid of labelled boxes. The trainer's name opens their details sheet. */
export function FactsGrid({ facts }: { facts: ReportFact[] }) {
  const router = useRouter();

  return (
    <View className="flex-row flex-wrap overflow-hidden rounded-xl border border-hairline bg-surface">
      {facts.map((fact, index) => {
        const body = (
          <>
            <Text className="text-eyebrow uppercase tracking-wider text-muted">{fact.label}</Text>
            <Text className={`text-label ${fact.trainerKey ? 'text-primary' : 'text-foreground'}`}>
              {fact.value}
            </Text>
          </>
        );
        const box = 'min-h-touch w-1/2 gap-xs border-hairline p-md';
        // Thin lines between boxes: after the first of each pair, and under every row but the last.
        const lines = {
          borderEndWidth: index % 2 === 0 ? 1 : 0,
          borderBottomWidth: index < facts.length - 2 + (facts.length % 2) ? 1 : 0,
        };
        const { trainerKey } = fact;
        return trainerKey ? (
          <Pressable
            key={fact.label}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/trainer/[key]', params: { key: trainerKey } })}
            className={`${box} active:opacity-70`}
            style={lines}
          >
            {body}
          </Pressable>
        ) : (
          <View key={fact.label} accessible className={box} style={lines}>
            {body}
          </View>
        );
      })}
    </View>
  );
}
