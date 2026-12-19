import { mayAddHorseHere } from './add-horse-button';

describe('mayAddHorseHere', () => {
  it('offers a trainer Add horse on their own page', () => {
    expect(mayAddHorseHere(true, { role: 'trainer' })).toBe(true);
  });

  it("never offers it on another trainer's profile, whoever looks", () => {
    expect(mayAddHorseHere(false, { role: 'trainer' })).toBe(false);
    expect(mayAddHorseHere(false, { role: 'owner' })).toBe(false);
    expect(mayAddHorseHere(false, { role: 'system_admin' })).toBe(false);
  });

  it('never offers it to owners or the admin, even when the page counts as their own', () => {
    expect(mayAddHorseHere(true, { role: 'owner' })).toBe(false);
    expect(mayAddHorseHere(true, { role: 'system_admin' })).toBe(false);
  });

  it('offers nothing when nobody is signed in', () => {
    expect(mayAddHorseHere(true, undefined)).toBe(false);
  });
});
