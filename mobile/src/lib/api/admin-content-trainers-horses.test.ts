import { ApiFailure } from '@/lib/api/client';
import { loadPickableHorses, readPickableHorses } from '@/lib/api/admin-content-trainers-horses';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const A = '0193a1f2-7d00-7000-8000-00000000a001';
const B = '0193a1f2-7d00-7000-8000-00000000a002';

describe('readPickableHorses', () => {
  it('keeps the shown horses in order, with the country bred in', () => {
    const items = [
      { id: A, name: 'Al Aseel', bredIn: 'USA', hidden: false },
      { id: B, name: 'Alpine Trail', bredIn: null, hidden: false },
    ];
    expect(readPickableHorses({ items })).toEqual([
      { id: A, name: 'Al Aseel', bredIn: 'USA' },
      { id: B, name: 'Alpine Trail', bredIn: undefined },
    ]);
  });

  it('leaves out a hidden horse, a row without a name and a row whose hidden mark is missing', () => {
    const items = [
      { id: A, name: 'Hidden One', hidden: true },
      { id: B, name: ' ', hidden: false },
      { id: A, name: 'No Mark' },
    ];
    expect(readPickableHorses({ items })).toEqual([]);
  });

  it('is nothing when the answer is not a list', () => {
    expect(readPickableHorses({})).toBeUndefined();
  });
});

describe('loadPickableHorses', () => {
  it('asks the admin list of horses', async () => {
    const call = jest.fn(() => Promise.resolve({ ok: true as const, data: { items: [] } }));
    await expect(loadPickableHorses(call)).resolves.toEqual([]);
    expect(call).toHaveBeenCalledWith('/admin/content/horses');
  });

  it('passes a problem on', async () => {
    const call = () => Promise.resolve({ ok: false as const, problem: 'network' as const });
    await expect(loadPickableHorses(call)).rejects.toEqual(new ApiFailure('network'));
  });
});
