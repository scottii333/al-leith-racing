import { keptButFailed, type ProfileSource } from './use-profile-pull';

const reload = () => Promise.resolve();
const source = (over: Partial<ProfileSource>): ProfileSource => ({
  data: [],
  failed: false,
  reload,
  ...over,
});

describe('keptButFailed', () => {
  it('is true when an ask failed but the list is still on screen', () => {
    expect(keptButFailed([source({}), source({ failed: true })])).toBe(true);
  });

  it('is false when the failed list never loaded, because its tab shows its own problem', () => {
    expect(keptButFailed([source({ failed: true, data: undefined }), source({})])).toBe(false);
  });

  it('is false when nothing failed', () => {
    expect(keptButFailed([source({}), source({ data: undefined })])).toBe(false);
  });

  it('counts an empty saved list as saved', () => {
    expect(keptButFailed([source({ failed: true, data: [] })])).toBe(true);
  });
});
