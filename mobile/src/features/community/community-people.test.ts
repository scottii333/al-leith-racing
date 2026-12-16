import type { ServerHorse } from '@/lib/api/horses';

import { filterTrainers, horseCountOf } from './community-people';

const KARL = { id: '01900000-0000-7000-8000-00000000000c', name: 'Karl Burke' };
const DOUG = { id: '01900000-0000-7000-8000-00000000000d', name: 'Doug Watson' };
const horse = (key: string, trainers: ServerHorse['trainers']): ServerHorse => ({
  id: key,
  key,
  name: key,
  trainers,
});

describe('the Trainers search', () => {
  it('shows every trainer until something is typed, then only the matching full names', () => {
    expect(filterTrainers([KARL, DOUG], '')).toEqual([KARL, DOUG]);
    expect(filterTrainers([KARL, DOUG], 'watson')).toEqual([DOUG]);
    expect(filterTrainers([KARL, DOUG], '  karl   BURKE ')).toEqual([KARL]);
    expect(filterTrainers([KARL, DOUG], 'nobody')).toEqual([]);
  });
});

describe('horseCountOf', () => {
  it('counts the horses a trainer account trains, a shared horse for each trainer', () => {
    const horses = [horse('a', [KARL]), horse('b', [KARL, DOUG]), horse('c', [])];
    expect(horseCountOf(KARL.id, horses)).toBe(2);
    expect(horseCountOf(DOUG.id, horses)).toBe(1);
    expect(horseCountOf('01900000-0000-7000-8000-0000000000ff', horses)).toBe(0);
  });
});
