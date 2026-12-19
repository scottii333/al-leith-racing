import { Alert, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { PopupHost } from '@/components/ui/popup-host';
import { SelectField } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { trainerNamesOf, useHorseTrainers } from '@/lib/api/admin-content-horse-trainers';
import type { ContentHorse } from '@/lib/api/admin-content-horses';
import { BRED_IN_CHOICES, isBredIn, NAME_MAX } from '@/lib/data/horse-input';

import { ContentForm } from '../shared/content-form';
import { HideRow } from '../shared/hide-restore';
import { trainersValue } from './horse-list';
import { useHorseEditor } from './use-horse-editor';

/**
 * The horse editor, and Add horse when no horse is given: a name, the country bred in, who trains
 * it (read only, a trainer's horses are set in the trainer's editor) and Hide or Restore. Checked
 * here first and again by our server, which also refuses a name a shown horse has.
 */
export function HorseEditor({ horse }: { horse?: ContentHorse }) {
  const { t } = useTranslation();
  const editor = useHorseEditor(horse);
  const { base } = editor;
  return (
    <PopupHost className="flex-1 bg-background">
      <ContentForm
        title={t(base ? 'adminContent.horses.edit' : 'addHorse.short')}
        kind="horse"
        dirty={editor.dirty}
        form={editor.form}
        onReload={editor.loadNewVersion}
      >
        {base?.hidden ? <HiddenLabel /> : null}
        <TextField
          testID="content-horse-name"
          label={t('addHorse.name')}
          placeholder={t('addHorse.name')}
          value={editor.name}
          onChangeText={editor.typeName}
          maxLength={NAME_MAX}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="off"
          error={editor.nameError}
        />
        <SelectField
          tone="form"
          label={t('addHorse.bredIn')}
          placeholder={t('adminContent.horses.notSet')}
          noneLabel={t('adminContent.horses.notSet')}
          options={BRED_IN_CHOICES.map((id) => ({ id, label: t(`horses.countries.${id}`) }))}
          value={editor.bredIn}
          onChange={(id) => editor.setBredIn(id && isBredIn(id) ? id : undefined)}
        />
        <TrainersRow horseId={base?.id} />
        {base ? <HideRow kind="horse" hidden={base.hidden} onPress={editor.toggleHidden} /> : null}
      </ContentForm>
    </PopupHost>
  );
}

/** "Hidden" with the crossed eye, above the boxes of a hidden horse. */
function HiddenLabel() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View className="flex-row items-center gap-xs">
      <Icon name="eye-slash" size={16} color={theme.primary} />
      <Text className="text-label font-semibold text-primary">{t('adminContent.hidden')}</Text>
    </View>
  );
}

/** Who trains the horse, as the trainers' editors set it; a tap names them all. */
function TrainersRow({ horseId }: { horseId: string | undefined }) {
  const { t } = useTranslation();
  const trainers = useHorseTrainers();
  const names = horseId && trainers ? trainerNamesOf(horseId, trainers) : [];
  return (
    <SettingsGroup>
      <SettingsRow
        label={t('adminContent.horses.trainers')}
        icon="users-three"
        value={trainersValue(names, t('adminContent.horses.none'))}
        onPress={() =>
          Alert.alert(
            t('adminContent.horses.trainers'),
            names.length > 0 ? names.join('\n') : t('adminContent.horses.noTrainers'),
            [{ text: t('admin.ok') }],
          )
        }
      />
    </SettingsGroup>
  );
}
