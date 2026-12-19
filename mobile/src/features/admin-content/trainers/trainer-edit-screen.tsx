import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';
import { trainerIdOf, useContentTrainers } from '@/lib/api/admin-content-trainers';

import { TrainerEditor } from './trainer-editor';

/**
 * A trainer's editor for the id in a link: the form once the trainer is known, "not found" for a
 * made-up or unknown id. Opened from the list it is already saved, so the wait shows nothing.
 */
export function TrainerEditScreen({ link }: { link: unknown }) {
  const { t } = useTranslation();
  const { trainers, failed, reload } = useContentTrainers();
  const id = trainerIdOf(link);
  const trainer = trainers?.find((other) => other.id === id);
  if (trainer) return <TrainerEditor key={trainer.id} trainer={trainer} />;
  if (id === undefined || trainers) {
    return (
      <ScreenPlaceholder
        title={t('adminContent.trainers.editTitle')}
        message={t('adminContent.problems.notFound')}
        back={{
          label: t('admin.cancel'),
          fallback: '/members/(account)/admin-content-trainers',
          sheet: true,
        }}
      />
    );
  }
  if (!failed) return null;
  return (
    <View className="flex-1 bg-background p-md">
      <LoadProblem title={t('adminContent.trainers.cantLoadOne')} onRetry={reload} />
    </View>
  );
}
