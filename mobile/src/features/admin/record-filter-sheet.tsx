import type { RecordFilter } from '@/lib/api/record-filter';

export type RecordFilterSheetProps = {
  visible: boolean;
  /** What is on now; each opening starts from it. */
  applied: RecordFilter;
  onApply: (filter: RecordFilter) => void;
  onClose: () => void;
};

/** Placeholder for the contract; the real sheet replaces this file. */
export function RecordFilterSheet(_props: RecordFilterSheetProps) {
  return null;
}
