import { Text, View } from 'react-native';

import { MoreMenu, type MoreAction } from '@/components/ui/more-menu';
import { useTranslation } from '@/i18n';
import type { HorseWin } from '@/lib/api/horse-wins';
import { formatDate } from '@/lib/format-date';
import { formatNumber } from '@/lib/format-number';

import { spokenWin, winLines } from './win-lines';

type WinRowProps = {
  win: HorseWin;
  /** Given to the trainer who added the horse: the "…" with Edit win and Remove win. */
  onEdit?: (win: HorseWin) => void;
  onRemove?: (win: HorseWin) => void;
};

/** One win of the Record: the race, where and when, and the facts that were entered. */
export function WinRow({ win, onEdit, onRemove }: WinRowProps) {
  const { t, language } = useTranslation();
  const lines = winLines(win, {
    distance: (metres) => t('races.distance', { metres: formatNumber(metres, language) }),
    level: (level) => t(`horseWins.levelsShort.${level}`),
    surface: (surface) => t(`horseWins.surfaces.${surface}`),
    date: (iso) => formatDate(iso, language),
  });
  const actions: MoreAction[] = [
    { id: 'edit', label: t('horseWins.edit'), icon: 'pencil' },
    { id: 'remove', label: t('horseWins.remove'), icon: 'trash', destructive: true },
  ];

  const date = formatDate(win.raceDate, language);
  const label = spokenWin(
    t('race.ticketLabel', { race: win.raceName, racecourse: win.racecourse, date }),
    lines,
  );

  return (
    <View
      className={`flex-row items-start gap-sm rounded-bar border border-hairline bg-surface ps-md ${onEdit && onRemove ? 'pe-xs' : 'pe-md'}`}
    >
      <View className="flex-1 py-compact">
        {/* One stop for a screen reader, so the "…" beside it is the only other one. */}
        <View accessible accessibilityLabel={label} className="gap-thin py-hair">
          <Text className="text-body font-semibold text-foreground">{lines.title}</Text>
          <Text className="text-row-note text-muted">{lines.place}</Text>
          {lines.facts ? <Text className="text-row-note text-muted">{lines.facts}</Text> : null}
        </View>
      </View>
      {onEdit && onRemove ? (
        <View className="mt-xs">
          <MoreMenu
            plain
            label={t('horseWins.moreLabel', { race: win.raceName })}
            title={win.raceName}
            actions={actions}
            onSelect={(id) => (id === 'edit' ? onEdit(win) : onRemove(win))}
            testID="win-more"
          />
        </View>
      ) : null}
    </View>
  );
}
