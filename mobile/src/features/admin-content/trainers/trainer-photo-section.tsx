import { ActivityIndicator, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { ContentTrainer } from '@/lib/api/admin-content-trainers';

import { BilingualField } from '../shared/bilingual-field';
import { PillButton } from './pill-button';
import type { TrainerForm } from './trainer-form';
import type { TrainerProblems } from './trainer-input';
import type { PhotoState } from './use-trainer-photo';

type SectionProps = {
  trainer: ContentTrainer;
  state: PhotoState;
  form: TrainerForm;
  problems: TrainerProblems;
  onChange: (patch: Partial<TrainerForm>) => void;
  onChoose: () => void;
  onRemove: () => void;
};

/** The photo with Change and Remove, then its description in both languages (our server keeps a photo only with it). */
export function TrainerPhotoSection({
  trainer,
  state,
  form,
  problems,
  onChange,
  ...actions
}: SectionProps) {
  const { t } = useTranslation();
  const words = (box: 'photoAltEn' | 'photoAltAr') =>
    problems[box] ? t(problems[box]) : undefined;
  return (
    <>
      <View className="gap-xs">
        <Text className="text-label font-semibold text-foreground">
          {t('adminContent.trainers.photo.label')}
        </Text>
        <View className="min-h-row flex-row items-center gap-compact rounded-card border border-hairline bg-surface px-sm py-xs">
          <PhotoRowBody trainer={trainer} state={state} {...actions} />
        </View>
      </View>
      <BilingualField
        label={t('adminContent.trainers.photo.description')}
        english={{
          value: form.photoAltEn,
          onChangeText: (photoAltEn) => onChange({ photoAltEn }),
          error: words('photoAltEn'),
        }}
        arabic={{
          value: form.photoAltAr,
          onChangeText: (photoAltAr) => onChange({ photoAltAr }),
          error: words('photoAltAr'),
        }}
      />
    </>
  );
}

type BodyProps = Pick<SectionProps, 'trainer' | 'state' | 'onChoose' | 'onRemove'>;

function PhotoRowBody({ trainer, state, onChoose, onRemove }: BodyProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (state.status === 'failed') {
    return (
      <>
        <View
          className="items-center justify-center rounded-full bg-tint"
          style={{ width: size.control, height: size.control }}
        >
          <Icon name="warning" size={22} color={theme.error} />
        </View>
        <View className="flex-1 gap-hair">
          <Text accessibilityRole="alert" className="text-label font-semibold text-error">
            {t('adminContent.trainers.photo.failed')}
          </Text>
          <Text className="text-caption text-muted">{t(state.words)}</Text>
        </View>
        <PillButton title={t('loadProblem.retry')} onPress={state.again} />
      </>
    );
  }
  const busy = state.status !== 'idle';
  return (
    <>
      <View
        className="items-center justify-center"
        style={{ width: size.control, height: size.control }}
      >
        <LogoAvatar photoUrl={trainer.photoUrl} size={size.control} />
        {busy ? <ActivityIndicator className="absolute" color={theme.foreground} /> : null}
      </View>
      {state.status === 'sending' ? (
        <Text className="flex-1 text-label font-semibold text-foreground">
          {t('adminContent.trainers.photo.sending')}
        </Text>
      ) : (
        <View className="flex-1 flex-row items-center justify-end gap-sm">
          <PillButton
            title={t(
              trainer.photoUrl
                ? 'adminContent.trainers.photo.change'
                : 'adminContent.trainers.photo.add',
            )}
            disabled={busy}
            onPress={onChoose}
          />
          {trainer.photoUrl ? (
            <PillButton
              title={t('adminContent.trainers.photo.remove')}
              tone="danger"
              disabled={busy}
              onPress={onRemove}
            />
          ) : null}
        </View>
      )}
    </>
  );
}
