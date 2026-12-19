/** Placeholder for the contract; the real component replaces this file. */
export type MonthYearFieldProps = {
  /** 1 to 12, or nothing for "Any month". */
  month?: number;
  /** A year, or nothing for "Any year". */
  year?: number;
  /** The years that may be chosen, oldest first. */
  years: readonly number[];
  /** The twelve month names in the phone's language, January first. */
  monthNames: readonly string[];
  anyMonth: string;
  anyYear: string;
  /** What a screen reader calls each box, such as "Month" and "Year". */
  monthLabel: string;
  yearLabel: string;
  onChange: (next: { month?: number; year?: number }) => void;
};

export function MonthYearField(_props: MonthYearFieldProps) {
  return null;
}
