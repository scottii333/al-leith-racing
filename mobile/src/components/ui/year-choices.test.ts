import { startYear, yearChoices } from '@/components/ui/year-choices';

describe('yearChoices', () => {
  it('lists every year from the oldest to the newest, oldest first', () => {
    expect(yearChoices(2020, 2023)).toEqual([2020, 2021, 2022, 2023]);
  });

  it('is one year when the two are the same, and empty when they are the wrong way round', () => {
    expect(yearChoices(2026, 2026)).toEqual([2026]);
    expect(yearChoices(2027, 2026)).toEqual([]);
  });
});

describe('startYear', () => {
  it('lands three years before the newest year', () => {
    expect(startYear(2001, 2026)).toBe(2023);
  });

  it('stays inside a short range', () => {
    expect(startYear(2025, 2026)).toBe(2025);
    expect(startYear(2026, 2026)).toBe(2026);
  });
});
