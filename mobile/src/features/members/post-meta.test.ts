import { postMeta } from './post-meta';

describe('postMeta', () => {
  it('joins the role and the time', () => {
    expect(postMeta({ role: 'Trainer', moment: '16 Dec 2026, 7:23 pm' })).toBe(
      'Trainer · 16 Dec 2026, 7:23 pm',
    );
  });

  it('adds "edited" after the time once the update was changed', () => {
    expect(postMeta({ role: 'Trainer', moment: '16 Dec 2026, 7:23 pm', edited: 'edited' })).toBe(
      'Trainer · 16 Dec 2026, 7:23 pm · edited',
    );
  });
});
