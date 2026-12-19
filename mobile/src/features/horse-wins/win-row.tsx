import { Text, View } from 'react-native';

import { MoreMenu, type MoreAction } from '@/components/ui/more-menu';
import { useTranslation } from '@/i18n';
import type { HorseWin } from '@/lib/api/horse-wins';
import { formatDate } from '@/lib/format-date';
import { formatNumber } from '@/lib/format-number';

import { winLines } from './win-lines';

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

  return (
    <View className="flex-row items-start gap-sm rounded-card border border-hairline bg-surface py-compact pe-sm ps-md">
      <View className="flex-1 gap-hair py-xs">
        <Text className="text-body font-semibold text-foreground">{lines.title}</Text>
        <Text className="text-caption text-muted">{lines.place}</Text>
        {lines.facts ? <Text className="text-caption text-muted">{lines.facts}</Text> : null}
      </View>
      {onEdit && onRemove ? (
        <MoreMenu
          plain
          label={t('horseWins.moreLabel', { race: win.raceName })}
          title={win.raceName}
          actions={actions}
          onSelect={(id) => (id === 'edit' ? onEdit(win) : onRemove(win))}
          testID="win-more"
        />
      ) : null}
    </View>
  );
}
