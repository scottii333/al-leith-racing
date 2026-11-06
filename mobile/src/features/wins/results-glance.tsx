import { Text, View } from 'react-native';

import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { OWNER_RESULTS } from '@/lib/data/stable-stats';
import { formatNumber } from '@/lib/format-number';

type TileProps = { title: string; value: string; text: string; navy?: boolean };

function Tile({ title, value, text, navy = false }: TileProps) {
  const ink = navy ? 'text-on-primary' : 'text-foreground';
  const soft = navy ? 'text-on-primary' : 'text-muted';
  return (
    <View
      accessible
      accessibilityLabel={`${title}: ${value}, ${text}`}
      className={`flex-1 gap-xs rounded-xl p-md ${navy ? 'bg-primary' : 'border border-hairline bg-surface'}`}
    >
      <Text className={`text-eyebrow uppercase tracking-wider ${soft}`}>{title}</Text>
      {/* One line always: a long figure (the prize money) shrinks to fit a narrow tile. */}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        className={`font-display text-number ${ink}`}
      >
        {value}
      </Text>
      <Text className={`text-caption ${soft}`}>{text}</Text>
    </View>
  );
}

/** The owner's figures, as on the website's Achievements page: wins, runs, placings and prize money. */
export function ResultsGlance() {
  const { t, language } = useTranslation();
  const { isTablet } = useScreenSize();
  const { uae, europe } = OWNER_RESULTS;
  const n = (value: number) => formatNumber(value, language);
  const prize = (
    <Tile
      title={t('winsPage.glance.prizeTitle')}
      value={t('winsPage.glance.prizeValue', { amount: n(uae.prizeMoneyAed) })}
      text={t('winsPage.glance.source')}
    />
  );

  return (
    <View className="gap-compact">
      <Text accessibilityRole="header" className="font-display text-section text-foreground">
        {t('winsPage.glance.title')}
      </Text>
      <View className="flex-row gap-sm">
        <Tile
          navy
          title={t('winsPage.glance.uaeTitle')}
          value={n(uae.wins)}
          text={t('winsPage.glance.uaeText', { runs: n(uae.runs), placings: n(uae.placings) })}
        />
        <Tile
          title={t('winsPage.glance.europeTitle')}
          value={n(europe.franceWins + europe.ukWins)}
          text={t('winsPage.glance.europeText', {
            france: n(europe.franceWins),
            uk: n(europe.ukWins),
            placings: n(europe.placings),
          })}
        />
        {isTablet ? prize : null}
      </View>
      {isTablet ? null : <View className="flex-row">{prize}</View>}
    </View>
  );
}
