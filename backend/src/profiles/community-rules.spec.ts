import { mustAcceptRules } from './community-rules.js';

describe('mustAcceptRules (decision 0076)', () => {
  it('asks a member who never agreed', () => {
    expect(mustAcceptRules(null, 1)).toBe(true);
  });

  it('asks again when the rules are newer than the ones agreed to', () => {
    expect(mustAcceptRules(1, 2)).toBe(true);
  });

  it('stops asking once the current rules are agreed', () => {
    expect(mustAcceptRules(2, 2)).toBe(false);
  });
});
