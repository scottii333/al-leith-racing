import {
  trainerPhoto,
  trainerThumb,
  winNewsPhoto,
  winPhoto,
  winSecondPhoto,
  winThumb,
} from '@/lib/content/photos';
import { SNAPSHOT } from '@/lib/content/snapshot';

const LINK = 'https://media.example/content/wins/1/a.jpg?X-Amz-Signature=abc';
const win = SNAPSHOT.wins[0]!;
const withNews = SNAPSHOT.wins.find((one) => one.slug.startsWith('majd-al-leith'))!;
const noPhoto = SNAPSHOT.trainers.find((one) => one.slug === 'ahmed-al-mehairbi')!;

describe('content photos', () => {
  it('uses the picture bundled in the app when the server sent no link', () => {
    expect(winPhoto(win)).toBeDefined();
    expect(winThumb(win)).toBeDefined();
    expect(trainerPhoto(SNAPSHOT.trainers[0]!)).toBeDefined();
    expect(trainerThumb(SNAPSHOT.trainers[0]!)).toBeDefined();
  });

  it("uses the server's link, saved under its name without the signature", () => {
    expect(winPhoto({ ...win, photoUrl: LINK })).toEqual({
      uri: LINK,
      cacheKey: 'https://media.example/content/wins/1/a.jpg',
    });
  });

  it('shows nothing for a trainer with no picture, so the screen shows the initials', () => {
    expect(trainerPhoto(noPhoto)).toBeUndefined();
    expect(trainerThumb(noPhoto)).toBeUndefined();
  });

  it('has a second picture only for a win that has one', () => {
    expect(winSecondPhoto(withNews)).toBeDefined();
    expect(winSecondPhoto(win)).toBeUndefined();
    expect(winSecondPhoto({ ...win, newsPhotoUrl: LINK })).toMatchObject({ uri: LINK });
  });

  it('gives the second picture to the race report when the win has one, else the main one', () => {
    expect(winNewsPhoto(withNews)).not.toBe(winPhoto(withNews));
    expect(winNewsPhoto(win)).toBe(winPhoto(win));
    expect(winNewsPhoto({ ...win, newsPhotoUrl: LINK })).toMatchObject({ uri: LINK });
  });
});
