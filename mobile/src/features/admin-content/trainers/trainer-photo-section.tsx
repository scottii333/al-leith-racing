import { ActivityIndicator, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { ContentTrainer } from '@/lib/api/admin-content-trainers';

import { ContentField } from '../shared/content-field';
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

/** The photo with Change and Remove, then its description (our server keeps a photo only with it). */
export function TrainerPhotoSection({
  trainer,
  state,
  form,
  problems,
  onChange,
  ...actions
}: SectionProps) {
  const { t } = useTranslation();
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
      <ContentField
        label={t('adminContent.trainers.photo.description')}
        language="en"
        showLanguage={false}
        value={form.photoAltEn}
        onChangeText={(photoAltEn) => onChange({ photoAltEn })}
        autoCapitalize="sentences"
        error={problems.photoAltEn ? t(problems.photoAltEn) : undefined}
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
        <PillButton title={t(state.button.title)} onPress={state.button.press} />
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
