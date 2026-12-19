import { FEELINGS, isFeeling } from './update-feelings';

describe('update feelings', () => {
  it('has the eight feelings of the design, in order', () => {
    expect(FEELINGS).toEqual([
      'happy',
      'excited',
      'proud',
      'thankful',
      'hopeful',
      'calm',
      'worried',
      'sad',
    ]);
  });

  it('knows its own feelings and nothing else', () => {
    expect(isFeeling('proud')).toBe(true);
    expect(isFeeling('angry')).toBe(false);
    expect(isFeeling('')).toBe(false);
  });
});
