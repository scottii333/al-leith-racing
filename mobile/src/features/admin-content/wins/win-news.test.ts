import { addAskWords } from './win-news';

const told = 'adminContent.wins.addAsk.text';
const nothingSent = 'adminContent.wins.addAsk.textOldRace';

describe('addAskWords (spec R40)', () => {
  // 20:00 UTC is already the next day, 27 December, in the UAE.
  const now = new Date('2026-12-26T20:00:00Z');

  it('says everyone is told for a race of today and of up to 14 days before it', () => {
    expect(addAskWords('2026-12-27', now)).toBe(told);
    expect(addAskWords('2026-12-13', now)).toBe(told);
  });

  it('says nothing is sent for a race 15 days ago or longer', () => {
    expect(addAskWords('2026-12-12', now)).toBe(nothingSent);
    expect(addAskWords('2019-03-30', now)).toBe(nothingSent);
  });

  it('counts the days across a new year', () => {
    const january = new Date('2027-01-05T08:00:00Z');
    expect(addAskWords('2026-12-22', january)).toBe(told);
    expect(addAskWords('2026-12-21', january)).toBe(nothingSent);
  });
});
