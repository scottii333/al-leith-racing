import { Link } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { EmptyBlock } from '@/components/ui/empty-block';
import { Icon } from '@/components/ui/icon';
import { useTrainerName } from '@/features/public-content/listed-horses';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { isHorseBreed, isHorseSex } from '@/lib/data/horse-input';
import { type HorseWin, horseRecord, type StableHorse } from '@/lib/data/stable-horses';

import { horseFacts } from './horse-facts';

/** The Overview: every detail has its line, and a missing one reads "Not added yet" (rule R9). */
export function HorseOverview({ horse }: { horse: StableHorse }) {
  const { t } = useTranslation();
  const facts = horseFacts(horse, {
    trainer: useTrainerName(),
    bredIn: (code) => t(`horses.countries.${code}`),
    sex: (value) => (isHorseSex(value) ? t(`horses.sexes.${value}`) : value),
    breed: (value) => (isHorseBreed(value) ? t(`horses.breeds.${value}`) : value),
    year: new Date().getFullYear(),
  });

  return (
    <View className="overflow-hidden rounded-bar border border-hairline bg-surface">
      {facts.map((fact, index) => (
        <Fragment key={fact.key}>
          {index > 0 ? <View className="h-hair bg-hairline" /> : null}
          <View className="min-h-touch flex-row items-center gap-md px-md py-compact">
            <Text className="flex-1 text-label font-normal text-muted">
              {t(`horses.facts.${fact.key}`)}
            </Text>
            <Text
              className={`shrink text-label ${fact.value ? 'font-medium text-foreground' : 'font-normal text-muted'}`}
            >
              {fact.value ?? t('horses.notAdded')}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

/** The Record: wins and Group wins from the wins list, the best win, then every win. */
export function HorseRecordPanel({ horse }: { horse: StableHorse }) {
  const { t } = useTranslation();
  const record = horseRecord(horse);
  if (record.wins === 0)
    return (
      <View className="pt-edge">
        <EmptyBlock icon="trophy" text={t('horses.noWins')} />
      </View>
    );

  return (
    <View className="gap-md">
      <View className="flex-row gap-sm">
        <Stat value={record.wins} label={t('horses.winsLabel')} />
        <Stat value={record.groupWins} label={t('horses.groupWinsLabel')} />
      </View>
      {record.best ? (
        <View className="gap-sm">
          <Text
            accessibilityRole="header"
            className="text-eyebrow uppercase tracking-widest text-muted"
          >
            {t('horses.bestWin')}
          </Text>
          <WinRow win={record.best} />
        </View>
      ) : null}
      <View className="gap-sm">
        <Text
          accessibilityRole="header"
          className="text-eyebrow uppercase tracking-widest text-muted"
        >
          {t('horses.everyWin')}
        </Text>
        {horse.wins.map((win) => (
          <WinRow key={win.key} win={win} />
        ))}
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1 rounded-card border border-hairline bg-surface px-md py-compact">
      <Text className="font-display text-number text-foreground">{value}</Text>
      <Text className="text-caption text-muted">{label}</Text>
    </View>
  );
}

/** One win; tapping it opens its race report. */
function WinRow({ win }: { win: HorseWin }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const grade = win.grade ? `${t(`report.grades.${win.grade}`)} · ` : '';
  const line = t('horses.winLine', {
    race: win.race,
    year: win.isoDate.slice(0, 4),
  });

  return (
    <Link href={`/win/${win.key}`} onPress={guardLinkPress} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${grade}${line}`}
        className="min-h-touch flex-row items-center gap-compact rounded-card border border-hairline bg-surface px-md py-compact active:opacity-70"
      >
        <Text className="flex-1 text-label text-foreground">{`${grade}${line}`}</Text>
        <Icon name={arrowForward()} size={14} color={theme.muted} />
      </Pressable>
    </Link>
  );
}
