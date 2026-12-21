import { Text, View } from 'react-native';

import { ErrorText } from '@/components/ui/error-text';
import { Icon } from '@/components/ui/icon';
import { PopupHost } from '@/components/ui/popup-host';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { AdminWin, WinsData } from '@/lib/api/admin-content-wins';

import { ContentForm } from '../shared/content-form';
import { HideRow } from '../shared/hide-restore';
import { hasErrors } from './win-form';
import { WinPhoto } from './win-photo';
import {
  DetailsSection,
  PeopleSection,
  TextBox,
  ReportSection,
  ResultSection,
  SectionTitle,
  type WinSectionProps,
} from './win-sections';
import { useWinEditor } from './use-win-editor';
import { useWinPhoto } from './use-win-photo';

type WinEditorProps = {
  /** The win to edit; left out for Add win. */
  win?: AdminWin;
  data: WinsData;
  reload: () => Promise<WinsData | undefined>;
};

/**
 * The win editor, and Add win when no win is given: the details, result, people and report in
 * English (the server writes the Arabic), and the photo. Checked here first and again by our server, which also
 * refuses a change someone else made first.
 */
export function WinEditor({ win, data, reload }: WinEditorProps) {
  const { t } = useTranslation();
  const editor = useWinEditor(win, reload);
  const { base, saver } = editor;
  const sections: WinSectionProps = {
    form: editor.form,
    errors: editor.errors,
    set: editor.set,
    horses: data.horses,
    trainers: data.trainers,
    setTrainers: editor.setTrainers,
  };
  // A conflict has its own alert, so the card the form draws for it stays away.
  const problem = saver.problem === 'conflict' ? undefined : saver.problem;
  return (
    <PopupHost className="flex-1 bg-background">
      <ContentForm
        title={t(base ? 'adminContent.wins.edit' : 'adminContent.wins.new')}
        action={base ? undefined : t('adminContent.wins.add')}
        kind="win"
        dirty={editor.dirty}
        form={{ ...saver, problem }}
        onReload={editor.loadNewVersion}
      >
        {base?.hidden ? <HiddenNote /> : null}
        {hasErrors(editor.errors) ? <ErrorText text={t('adminContent.wins.checkBoxes')} /> : null}
        <DetailsSection {...sections} />
        <ResultSection {...sections} />
        <PeopleSection {...sections} />
        <ReportSection {...sections} />
        <PhotoSection editor={editor} sections={sections} />
        {base ? <HideRow kind="win" hidden={base.hidden} onPress={editor.toggleHidden} /> : null}
      </ContentForm>
    </PopupHost>
  );
}

/** A cream card saying the win is hidden, above the boxes of a hidden win. */
function HiddenNote() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View className="min-h-row flex-row items-center gap-sm rounded-card bg-tint px-md">
      <Icon name="eye-slash" size={20} color={theme.foreground} />
      <Text className="flex-1 text-body text-foreground">{t('adminContent.hiddenText')}</Text>
    </View>
  );
}

type Editor = ReturnType<typeof useWinEditor>;

/** The win's photo and its description, then the second photo when the win has one. */
function PhotoSection({ editor, sections }: { editor: Editor; sections: WinSectionProps }) {
  const { t } = useTranslation();
  const { base } = editor;
  return (
    <>
      <SectionTitle>{t('adminContent.wins.photo')}</SectionTitle>
      {base ? (
        <SavedPhoto editor={editor} win={base} slot="photo" />
      ) : (
        <WinPhoto
          url={undefined}
          pickedUri={editor.picked?.uri}
          state="idle"
          focus={editor.form.photoFocusX}
          onFocus={editor.setFocus}
          onPick={editor.pickNewPhoto}
          onRetry={editor.pickNewPhoto}
        />
      )}
      {base || editor.picked ? (
        <TextBox {...sections} text="photoAlt" label={t('adminContent.wins.photoAlt')} multiline />
      ) : null}
      {base?.newsPhotoUrl ? (
        <>
          <SectionTitle>{t('adminContent.wins.newsPhoto')}</SectionTitle>
          <SavedPhoto editor={editor} win={base} slot="news-photo" />
          <TextBox
            {...sections}
            text="newsPhotoAlt"
            label={t('adminContent.wins.photoAlt')}
            multiline
          />
        </>
      ) : null}
    </>
  );
}

/** A saved win's photo: choosing a new one sends it at once, as the canvas draws it. */
function SavedPhoto(props: { editor: Editor; win: AdminWin; slot: 'photo' | 'news-photo' }) {
  const { editor, win, slot } = props;
  const photo = useWinPhoto({ win, slot, onSaved: editor.keepPhotoVersion });
  const main = slot === 'photo';
  return (
    <WinPhoto
      url={main ? win.photoUrl : win.newsPhotoUrl}
      state={photo.state}
      focus={main ? editor.form.photoFocusX : undefined}
      onFocus={main ? editor.setFocus : undefined}
      onPick={photo.pick}
      onRetry={photo.retry}
    />
  );
}
