import { useMemo } from 'react';

import { MonthYearField } from '@/components/ui/month-year-field';
import { SelectField, type SelectOption } from '@/components/ui/select-field';
import { FilterSheet } from '@/features/trainer-filter/filter-sheet';
import { SheetSection } from '@/features/trainer-filter/filter-rows';
import { pluralForm } from '@/features/races/race-text';
import { useTranslation } from '@/i18n';
import { useAdminRecord, useRecordCount } from '@/lib/api/admin-record';
import { NO_FILTER, type RecordFilter, tidyFilter } from '@/lib/api/record-filter';

import {
  CONTENT_CHOICES,
  contentOn,
  monthNames,
  recordYears,
  REPORTED_CHOICES,
  reportedOn,
  SHOW_CHOICES,
  withContent,
  withDate,
  withReported,
  withShow,
} from './record-filter-draft';

export type RecordFilterSheetProps = {
  visible: boolean;
  /** What is on now; each opening starts from it. */
  applied: RecordFilter;
  onApply: (filter: RecordFilter) => void;
  onClose: () => void;
};

/** The Filter sheet of the admin record: Show, Reported or Content (one each), Date. */
export function RecordFilterSheet({ visible, applied, onApply, onClose }: RecordFilterSheetProps) {
  const { t } = useTranslation();
  return (
    <FilterSheet
      visible={visible}
      title={t('adminRecord.filter.title')}
      applied={applied}
      cleared={NO_FILTER}
      useShowLabel={useShowEntries}
      onApply={(draft) => onApply(tidyFilter(draft))}
      onClose={onClose}
    >
      {(draft, setDraft) => <Sections draft={draft} setDraft={setDraft} />}
    </FilterSheet>
  );
}

/** The bottom button's words, with the count of what the draft would show. */
function useShowEntries(draft: RecordFilter): string {
  const { t, language } = useTranslation();
  const count = useRecordCount(tidyFilter(draft));
  if (count === undefined) return t('adminRecord.filter.showWait');
  return t(`adminRecord.filter.showEntries.${pluralForm(count, language)}`, {
    count: String(count),
  });
}

/** The Year wheel's choices, read from the whole record so choosing a year never hides older ones. */
function useRecordYears(chosen: number | undefined): number[] {
  const loaded = useAdminRecord(NO_FILTER).entries;
  return useMemo(
    () =>
      recordYears(
        (loaded ?? []).map((entry) => entry.createdAt),
        new Date().getFullYear(),
        chosen,
      ),
    [loaded, chosen],
  );
}

type SectionsProps = { draft: RecordFilter; setDraft: (draft: RecordFilter) => void };

function Sections({ draft, setDraft }: SectionsProps) {
  const { t, language } = useTranslation();
  const years = useRecordYears(draft.year);
  const months = useMemo(() => monthNames(language), [language]);
  const shows: SelectOption[] = SHOW_CHOICES.map((id) => ({
    id,
    label: t(`adminRecord.filter.shows.${id}`),
  }));
  const reporteds: SelectOption[] = REPORTED_CHOICES.map((id) => ({
    id,
    label: t(`adminRecord.filter.reporteds.${id}`),
  }));
  const contents: SelectOption[] = CONTENT_CHOICES.map((id) => ({
    id,
    label: t(`adminRecord.filter.contents.${id}`),
  }));
  return (
    <>
      <SheetSection title={t('adminRecord.filter.show')} one={false}>
        <SelectField
          hideLabel
          caret="down"
          label={t('adminRecord.filter.show')}
          placeholder={t('adminRecord.filter.shows.all')}
          options={shows}
          value={draft.show ?? 'all'}
          onChange={(id) => setDraft(withShow(draft, id))}
          testID="filter-show"
        />
      </SheetSection>
      {contentOn(draft) ? (
        <SheetSection title={t('adminRecord.filter.content')} one={false}>
          <SelectField
            hideLabel
            caret="down"
            label={t('adminRecord.filter.content')}
            placeholder={t('adminRecord.filter.contents.any')}
            options={contents}
            value={draft.content ?? 'any'}
            onChange={(id) => setDraft(withContent(draft, id))}
            testID="filter-content"
          />
        </SheetSection>
      ) : (
        <SheetSection title={t('adminRecord.filter.reported')} one={false}>
          <SelectField
            hideLabel
            caret="down"
            disabled={!reportedOn(draft)}
            label={t('adminRecord.filter.reported')}
            placeholder={t('adminRecord.filter.reporteds.any')}
            options={reporteds}
            value={draft.reported ?? 'any'}
            onChange={(id) => setDraft(withReported(draft, id))}
            testID="filter-reported"
          />
        </SheetSection>
      )}
      <SheetSection title={t('adminRecord.filter.date')} one={false}>
        <MonthYearField
          month={draft.month}
          year={draft.year}
          years={years}
          monthNames={months}
          anyMonth={t('adminRecord.filter.anyMonth')}
          anyYear={t('adminRecord.filter.anyYear')}
          monthLabel={t('adminRecord.filter.month')}
          yearLabel={t('adminRecord.filter.year')}
          onChange={(next) => setDraft(withDate(draft, next))}
        />
      </SheetSection>
    </>
  );
}
