import { editUpdateHref } from './edit-update-href';

describe('editUpdateHref', () => {
  it("opens that update's edit screen", () => {
    expect(editUpdateHref('u-1')).toBe('/members/edit-update/u-1');
  });

  it('keeps an odd id inside the path', () => {
    expect(editUpdateHref('a/b?c')).toBe('/members/edit-update/a%2Fb%3Fc');
  });
});
