import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';
import { useContentHorses } from '@/lib/api/admin-content-horses';
import { uuid } from '@/lib/api/read';

import { HorseEditor } from './horse-editor';

const HORSES = '/members/(account)/admin-content-horses';

/**
 * The editor for the horse in a link, once it is known: "not found" for a made-up or unknown id.
 * Opened from the list it is already saved, so the wait shows nothing.
 */
export function HorseGate({ horseId }: { horseId: unknown }) {
  const { t } = useTranslation();
  const server = useContentHorses();
  const id = uuid(horseId);
  const horse = server.horses?.find((item) => item.id === id);
  if (horse) return <HorseEditor horse={horse} />;
  if (id === undefined || server.horses !== undefined) {
    return (
      <ScreenPlaceholder
        title={t('adminContent.horses.edit')}
        message={t('adminContent.horses.notFound')}
        back={{ label: t('admin.cancel'), fallback: HORSES, sheet: true }}
      />
    );
  }
  if (!server.failed) return null;
  return (
    <View className="flex-1 bg-background p-md">
      <LoadProblem title={t('horses.cantLoad')} onRetry={server.reload} />
    </View>
  );
}
