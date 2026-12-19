import { useState } from 'react';

import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useTranslation } from '@/i18n';
import { type ContentTrainer, useContentTrainers } from '@/lib/api/admin-content-trainers';

import { ContentForm } from '../shared/content-form';
import { HiddenBar, HideRow } from '../shared/hide-restore';
import { TrainerFields } from './trainer-fields';
import { TrainerHorsesPicker } from './trainer-horses-picker';
import { TrainerPhotoSection } from './trainer-photo-section';
import { useTrainerEditor } from './use-trainer-editor';
import { useTrainerPhoto } from './use-trainer-photo';

/**
 * The trainer editor, for a new trainer or one that exists (system admin only). Save sends the
 * boxes and then the horses; the photo is sent the moment it is chosen, as the canvas draws it.
 */
export function TrainerEditor({ trainer }: { trainer: ContentTrainer | undefined }) {
  const { t } = useTranslation();
  const { reload } = useContentTrainers();
  const editor = useTrainerEditor(trainer, reload);
  const [picking, setPicking] = useState(false);
  const { base, form } = editor;

  if (picking) {
    return (
      <TrainerHorsesPicker
        chosen={form.horseIds}
        onCancel={() => setPicking(false)}
        onDone={(horseIds) => {
          editor.change({ horseIds });
          setPicking(false);
        }}
      />
    );
  }
  return (
    <ContentForm
      title={t(base ? 'adminContent.trainers.editTitle' : 'adminContent.trainers.newTitle')}
      kind="trainer"
      dirty={editor.dirty}
      form={editor.content}
      onReload={editor.reloadForm}
    >
      {base?.hidden ? <HiddenBar onRestore={() => editor.visibility.ask('restore')} /> : null}
      <TrainerFields form={form} problems={editor.problems} onChange={editor.change} />
      {base ? <PhotoPart trainer={base} editor={editor} reload={reload} /> : null}
      <SettingsGroup>
        <SettingsRow
          label={t('adminContent.rows.horses')}
          icon="horse"
          value={String(form.horseIds.length)}
          onPress={() => setPicking(true)}
        />
      </SettingsGroup>
      {base && !base.hidden ? (
        <HideRow kind="trainer" hidden={false} onPress={() => editor.visibility.ask('hide')} />
      ) : null}
    </ContentForm>
  );
}

type PartProps = {
  trainer: ContentTrainer;
  editor: ReturnType<typeof useTrainerEditor>;
  reload: () => Promise<readonly ContentTrainer[] | undefined>;
};

/** The photo and its description, which a trainer that is not saved yet does not have. */
function PhotoPart({ trainer, editor, reload }: PartProps) {
  const photo = useTrainerPhoto({
    trainer,
    keepText: editor.keepText,
    onKept: editor.setBase,
    reload,
    onConflict: () => editor.content.showProblem('conflict'),
  });
  return (
    <TrainerPhotoSection
      trainer={trainer}
      state={photo.state}
      form={editor.form}
      problems={editor.problems}
      onChange={editor.change}
      onChoose={photo.choose}
      onRemove={photo.remove}
    />
  );
}
