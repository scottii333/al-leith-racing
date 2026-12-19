import {
  monthRows,
  monthToRow,
  rowToMonth,
  rowToYear,
  yearRows,
  yearToRow,
} from '@/components/ui/month-year-rows';

const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2024, 2025, 2026];

describe('the wheel lists', () => {
  it('start with the Any row, then the months or the years', () => {
    expect(monthRows('Any month', NAMES)).toHaveLength(13);
    expect(monthRows('Any month', NAMES).slice(0, 2)).toEqual(['Any month', 'Jan']);
    expect(yearRows('Any year', YEARS)).toEqual(['Any year', '2024', '2025', '2026']);
  });
});

describe('months and rows', () => {
  it('put no month on row 0 and January to December on rows 1 to 12', () => {
    expect(monthToRow(undefined)).toBe(0);
    expect(monthToRow(1)).toBe(1);
    expect(monthToRow(12)).toBe(12);
    expect(rowToMonth(0)).toBeUndefined();
    expect(rowToMonth(7)).toBe(7);
  });

  it('treat a month outside 1 to 12 as no month', () => {
    expect(monthToRow(0)).toBe(0);
    expect(monthToRow(13)).toBe(0);
    expect(rowToMonth(13)).toBeUndefined();
  });
});

describe('years and rows', () => {
  it('put no year on row 0 and each year one row after its place in the list', () => {
    expect(yearToRow(undefined, YEARS)).toBe(0);
    expect(yearToRow(2024, YEARS)).toBe(1);
    expect(yearToRow(2026, YEARS)).toBe(3);
    expect(rowToYear(0, YEARS)).toBeUndefined();
    expect(rowToYear(2, YEARS)).toBe(2025);
  });

  it('treat a year that is not in the list as no year', () => {
    expect(yearToRow(1999, YEARS)).toBe(0);
    expect(rowToYear(9, YEARS)).toBeUndefined();
  });
});
