import { useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScroll } from '@/components/ui/form-scroll';
import { LoadProblem } from '@/components/ui/load-problem';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { SheetHeader } from '@/components/ui/sheet-header';
import { DISPLAY_MAX_SCALE, size, spacing } from '@/constants/theme';
import { ChoiceChips } from '@/features/admin/choice-chips';
import { useTranslation } from '@/i18n';
import {
  type ContentTrainer,
  TRAINER_COUNTRIES,
  type TrainerCountry,
  useContentTrainers,
} from '@/lib/api/admin-content-trainers';
import { useTrainerWrites } from '@/lib/api/admin-content-trainers-write';
import type { ContentWrite } from '@/lib/api/admin-content-write';

import { ContentProblemNote } from '../shared/content-problem-note';
import { useContentSave } from '../shared/use-content-save';
import { ReorderList } from './reorder-list';
import { changedCountries, moveId, type Orders, ordersOf, shownName } from './trainer-list';

/** Account › Admin › Content › Trainers › Reorder: the order of the shown trainers inside each country, saved together. */
export function ReorderScreen() {
  const { t } = useTranslation();
  const { trainers, failed, reload } = useContentTrainers();
  if (trainers) return <ReorderForm trainers={trainers} reload={reload} />;
  if (!failed) return null;
  return (
    <View className="flex-1 bg-background p-md">
      <LoadProblem title={t('community.cantLoad')} onRetry={reload} />
    </View>
  );
}

type FormProps = { trainers: readonly ContentTrainer[]; reload: () => Promise<unknown> };

function ReorderForm({ trainers, reload }: FormProps) {
  const { t, language } = useTranslation();
  const insets = useSafeAreaInsets();
  const writes = useTrainerWrites();
  const [orders, setOrders] = useState<Orders>(() => ordersOf(trainers));
  const [saved, setSaved] = useState<Orders>(orders);
  const [country, setCountry] = useState<TrainerCountry>('uae');
  const [dragging, setDragging] = useState(false);
  const dirty = changedCountries(orders, saved).length > 0;

  // One country at a time; a country that was kept stays kept even if a later one is refused.
  const save = async (): Promise<ContentWrite | undefined> => {
    let result: ContentWrite | undefined;
    for (const changed of changedCountries(orders, saved)) {
      result = await writes.reorder(changed, orders[changed]);
      if (!result.ok) return result;
      setSaved((now) => ({ ...now, [changed]: orders[changed] }));
    }
    return result;
  };
  const form = useContentSave({
    kind: 'trainer',
    dirty,
    save,
    saved: 'adminContent.trainers.orderSaved',
  });
  const byId = new Map(trainers.map((trainer) => [trainer.id, trainer]));
  const items = orders[country].flatMap((id) => {
    const trainer = byId.get(id);
    return trainer
      ? [{ id, label: shownName(trainer, language), content: <Person trainer={trainer} /> }]
      : [];
  });

  return (
    <View className="flex-1 bg-background">
      <SheetHeader
        title={t('adminContent.trainers.reorder')}
        cancel={t('admin.cancel')}
        onCancel={form.cancel}
        action={t('admin.save')}
        onAction={form.submit}
        actionOff={!dirty}
      />
      <FormScroll
        scrollEnabled={!dragging}
        contentContainerClassName="gap-lg self-center px-md pt-sm"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <ContentProblemNote problem={form.problem} kind="trainer" onReload={reload} />
        <ChoiceChips
          label={t('adminContent.trainers.country')}
          choices={TRAINER_COUNTRIES}
          value={country}
          wordOf={(choice) => t(`adminContent.trainers.short.${choice}`)}
          onChange={setCountry}
        />
        <ReorderList
          items={items}
          onMove={(id, to) =>
            setOrders((now) => ({ ...now, [country]: moveId(now[country], id, to) }))
          }
          onDragging={setDragging}
        />
      </FormScroll>
    </View>
  );
}

/** A trainer's photo, name and horse inside a row that can be dragged. */
function Person({ trainer }: { trainer: ContentTrainer }) {
  const { language } = useTranslation();
  return (
    <>
      <LogoAvatar photoUrl={trainer.photoUrl} size={size.avatar} />
      <View className="flex-1 gap-hair">
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
          className="text-body font-semibold text-foreground"
        >
          {shownName(trainer, language)}
        </Text>
        {trainer.knownFor ? (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
            className="text-caption text-muted"
          >
            {trainer.knownFor}
          </Text>
        ) : null}
      </View>
    </>
  );
}
