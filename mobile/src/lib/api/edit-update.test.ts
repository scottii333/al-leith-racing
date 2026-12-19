import { saveUpdateEdit, type UpdateEdit } from '@/lib/api/edit-update';

const edit: UpdateEdit = {
  horseId: null,
  feeling: 'proud',
  description: null,
  media: [{ id: 'm-1' }, { key: 'updates/t/1.mov', seconds: 12 }],
};

describe('saveUpdateEdit', () => {
  it('sends the whole update to that update and says it is saved', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: {} });
    expect(await saveUpdateEdit('u1', edit, call)).toBe('saved');
    expect(call).toHaveBeenCalledWith('/updates/u1', { patch: edit });
  });

  it('keeps an odd id inside the path', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: {} });
    await saveUpdateEdit('a/b?c', edit, call);
    expect(call).toHaveBeenCalledWith('/updates/a%2Fb%3Fc', { patch: edit });
  });

  it.each([
    ['signed-out', 'signed-out'],
    ['no-pass', 'network'],
    ['network', 'network'],
    ['unavailable', 'unavailable'],
    ['refused', 'refused'],
    ['not-found', 'refused'],
  ] as const)('explains a %s answer as %s', async (problem, result) => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem });
    expect(await saveUpdateEdit('u1', edit, call)).toBe(result);
  });
});
