import { initials } from './initials';

describe('initials', () => {
  it('takes the first letter of the first two capitalised words', () => {
    expect(initials('Ahmed Al Mehairbi')).toBe('AA');
  });

  it('skips small words such as "de"', () => {
    expect(initials('Damien de Watrigant')).toBe('DW');
  });

  it('works for Arabic names, which have no capital letters, by giving nothing rather than a wrong letter', () => {
    expect(initials('أحمد المحيربي')).toBe('');
  });
});
