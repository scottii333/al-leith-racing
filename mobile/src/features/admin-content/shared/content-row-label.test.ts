import { contentRowLabel } from './content-row-label';

describe('contentRowLabel', () => {
  it('says the item, its line and that it is hidden, in that order', () => {
    expect(
      contentRowLabel({ open: 'Open Karl Burke', sub: 'Miss Yechance', hidden: 'Hidden' }),
    ).toBe('Open Karl Burke, Miss Yechance, Hidden');
  });

  it('leaves out what is not there', () => {
    expect(contentRowLabel({ open: 'Open Vercors' })).toBe('Open Vercors');
    expect(contentRowLabel({ open: 'Open Vercors', hidden: 'Hidden' })).toBe(
      'Open Vercors, Hidden',
    );
  });
});
