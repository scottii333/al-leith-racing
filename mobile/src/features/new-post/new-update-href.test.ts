import { newUpdateHref } from './new-update-href';

describe('newUpdateHref', () => {
  it('opens New update over Horses or Account when the trainer is there', () => {
    expect(newUpdateHref(['members', '(horses)', 'horses'])).toBe('/members/(horses)/new-post');
    expect(newUpdateHref(['members', '(account)', 'account'])).toBe('/members/(account)/new-post');
  });

  it('opens it over Updates from Updates and from Races', () => {
    expect(newUpdateHref(['members', '(home)', 'home'])).toBe('/members/(home)/new-post');
    expect(newUpdateHref(['members', '(races)', 'races'])).toBe('/members/(home)/new-post');
  });
});
