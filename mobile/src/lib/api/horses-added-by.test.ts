import { readHorse } from '@/lib/api/horses';

const row = { id: 'h1', slug: 'sample-star', name: 'Sample Star' };

describe('readHorse, who added the horse', () => {
  it('keeps the account that added the horse', () => {
    expect(readHorse({ ...row, addedBy: 'acct-karl' })?.addedBy).toBe('acct-karl');
  });

  it('has none when the answer has none or a wrong one', () => {
    expect(readHorse(row)?.addedBy).toBeUndefined();
    expect(readHorse({ ...row, addedBy: 42 })?.addedBy).toBeUndefined();
  });
});
