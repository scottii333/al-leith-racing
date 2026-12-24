import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScroll, useScrollToLine } from '@/components/ui/form-scroll';
import { PopupHost } from '@/components/ui/popup-host';
import { SheetHeader } from '@/components/ui/sheet-header';
import { SheetModal } from '@/components/ui/sheet-modal';
import { spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';

import { HorseBoxes } from './horse-boxes';
import type { HorseEditing } from './horse-editing';
import { useHorseForm } from './use-horse-form';

type AddHorseSheetProps = {
  visible: boolean;
  /** The trainer's horses so far, so a name they already have is caught before asking our server. */
  horses: readonly { id?: string; name: string }[];
  onClose: () => void;
  /** The horse to edit, filled in; leave out for Add a horse. */
  editing?: HorseEditing;
};

/**
 * Add a horse (trainers only): the name is required; the sex, breed, colour, year foaled, country
 * bred, sire and dam are optional (decision 0033, rule R9). The photo spot on top is optional too (rule R29).
 */
export function AddHorseSheet({ visible, horses, onClose, editing }: AddHorseSheetProps) {
  const horseForm = useHorseForm(horses, onClose, editing);
  return (
    <SheetModal visible={visible} onRequestClose={horseForm.cancel}>
      <SheetBody {...horseForm} />
    </SheetModal>
  );
}

/**
 * The form without a sheet around it, so Add race can show it in its own sheet (a second sheet on
 * top does not open reliably).
 */
export function AddHorseForm({ horses, onClose }: Pick<AddHorseSheetProps, 'horses' | 'onClose'>) {
  return <SheetBody {...useHorseForm(horses, onClose)} />;
}

/** The form: Cancel and Add on top, then the boxes in the order of the canvas. */
function SheetBody(props: ReturnType<typeof useHorseForm>) {
  const { save, saveProblem, cancel, changed, editing } = props;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scroll = useScrollToLine(saveProblem);

  return (
    <PopupHost className="flex-1 bg-background">
      <SheetHeader
        title={t(editing ? 'horseActions.edit' : 'addHorse.title')}
        cancel={t('addHorse.cancel')}
        onCancel={cancel}
        action={t(editing ? 'admin.save' : 'addHorse.save')}
        onAction={save}
        actionTestID="add-horse-save"
        actionOff={editing && !changed}
      />
      <FormScroll
        ref={scroll}
        contentContainerClassName="gap-md self-center px-md pt-sm"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <HorseBoxes {...props} />
      </FormScroll>
    </PopupHost>
  );
}
