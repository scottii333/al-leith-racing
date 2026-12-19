import { Modal } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/ui/error-text';
import { FormScroll } from '@/components/ui/form-scroll';
import { SaveProblemText } from '@/components/ui/save-problem-text';
import { PopupHost } from '@/components/ui/popup-host';
import { SheetHeader } from '@/components/ui/sheet-header';
import { spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';

import { useWinForm, type WinEditing } from './use-win-form';
import { WinFields } from './win-fields';
import type { WinSaveLine } from './win-form-outcome';

type AddWinSheetProps = {
  visible: boolean;
  /** Our server's id of the horse the win belongs to. */
  horseId: string;
  onClose: () => void;
  /** The win to edit, filled in; leave out for Add a win. */
  editing?: WinEditing;
};

/**
 * Add a win, or Edit win, for a horse the trainer added: the race name, racecourse, country and
 * day are required, and the other boxes are optional (decision 0088, rule R28).
 */
export function AddWinSheet({ visible, horseId, onClose, editing }: AddWinSheetProps) {
  const winForm = useWinForm(horseId, onClose, editing);
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={winForm.cancel}
    >
      {/* Its own safe area, so the bottom gap is the home bar only, not the tab bar the sheet covers. */}
      <SafeAreaProvider>
        <SheetBody {...winForm} editing={editing !== undefined} />
      </SafeAreaProvider>
    </Modal>
  );
}

function SheetBody(props: ReturnType<typeof useWinForm> & { editing: boolean }) {
  const { form, set, problems, line, save, cancel, changed, editing } = props;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <PopupHost className="flex-1 bg-background">
      <SheetHeader
        title={t(editing ? 'horseWins.edit' : 'horseWins.form.title')}
        cancel={t('horseWins.form.cancel')}
        onCancel={cancel}
        action={t(editing ? 'horseWins.form.save' : 'horseWins.form.add')}
        onAction={save}
        actionTestID="win-save"
        actionOff={editing && !changed}
      />
      <FormScroll
        contentContainerClassName="gap-md px-md pt-sm"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <SaveLine line={line} />
        <WinFields form={form} set={set} problems={problems} />
      </FormScroll>
    </PopupHost>
  );
}

/** The line over the boxes: the win is already on the record, or why our server did not keep it. */
function SaveLine({ line }: { line: WinSaveLine | undefined }) {
  const { t } = useTranslation();
  if (line === 'duplicate') return <ErrorText text={t('horseWins.errors.duplicate')} />;
  return <SaveProblemText problem={line} />;
}
