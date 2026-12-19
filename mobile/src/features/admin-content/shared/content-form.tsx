import type { ReactNode } from 'react';

import { useTranslation } from '@/i18n';
import { SheetFrame } from '@/features/admin/sheet-frame';

import { ContentProblemNote } from './content-problem-note';
import type { ContentKind } from './content-kind';
import type { useContentSave } from './use-content-save';

type ContentFormProps = {
  /** "Edit trainer", "New horse": the sheet's title, already translated. */
  title: string;
  kind: ContentKind;
  dirty: boolean;
  /** The words on the action button: "Save" by default, "Add" on a form that adds. */
  action?: string;
  /** True while a box has a problem, so Save stays off even though something changed. */
  saveOff?: boolean;
  form: ReturnType<typeof useContentSave>;
  /** Loads the item again after "someone changed this". */
  onReload: () => unknown;
  children: ReactNode;
};

/**
 * The frame of every content editor: Cancel, the title and Save on top (Save is off until something
 * changed and spins while saving), then why the last save failed, then the boxes.
 */
export function ContentForm({
  title,
  kind,
  dirty,
  action,
  saveOff = false,
  form,
  onReload,
  children,
}: ContentFormProps) {
  const { t } = useTranslation();
  return (
    <SheetFrame
      title={title}
      cancel={t('admin.cancel')}
      onCancel={form.cancel}
      action={action ?? t('admin.save')}
      onAction={form.submit}
      actionOff={!dirty || saveOff}
    >
      <ContentProblemNote problem={form.problem} kind={kind} onReload={onReload} />
      {children}
    </SheetFrame>
  );
}
