// Where every boost, treat and obstacle stands. The first race uses the approved layout; later races are dealt from the same rules.
import { LANES, RACE_M } from './track.js';

export const FIRST_ROW = 60,
  ROW_GAP = 23,
  SHOES = 4,
  SHOE_GAP = 1.7;

const APPROVED = [
  'barrels shoes hay ring boost',
  'boost barrels ring shoes hay',
  'shoes ring boost hay barrels',
  'hay boost shoes barrels ring',
  'hurdle',
  'ring hay barrels boost shoes',
  'mud carrot barrels shoes boost',
  'carrot shoes mud boost barrels',
  'boost barrels shoes mud carrot',
  'shoes boost carrot barrels mud',
  'barrels mud boost carrot shoes',
  'hurdle',
  'barrels shoes boost ring hay',
  'hay boost barrels shoes ring',
  'shoes hay ring barrels boost',
  'boost ring shoes hay barrels',
  'ring barrels hay boost shoes',
  'barrels carrot boost mud shoes',
  'hurdle',
  'carrot shoes barrels boost mud',
  'mud boost shoes carrot barrels',
  'shoes mud carrot barrels boost',
  'boost barrels mud shoes carrot',
];

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const shuffled = (list, rnd) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function dealt(seed) {
  const rnd = seeded(seed),
    count = APPROVED.length;
  let best = -1;
  return APPROVED.map((_, i) => {
    if (i % 7 === 4) return 'hurdle';
    const hard = rnd() < 0.5 ? ['barrels', 'hay'] : ['barrels', 'mud'];
    const kinds = ['boost', 'shoes', rnd() < 0.55 ? 'ring' : 'carrot', ...hard];
    // The boost never stays in the same lane two rows running, so riding straight on never wins the race.
    let row;
    do row = shuffled(kinds, rnd);
    while (row.indexOf('boost') === best && i < count - 1);
    best = row.indexOf('boost');
    return row.join(' ');
  });
}

export function course(seed = 0) {
  const rows = (seed ? dealt(seed) : APPROVED).map((text, index) => {
    const d = FIRST_ROW + index * ROW_GAP;
    const kinds = text === 'hurdle' ? Array(LANES).fill('hurdle') : text.split(' ');
    const pieces = kinds.map((kind, lane) => ({
      kind,
      lane,
      d,
      row: index,
      used: false,
      left: kind === 'shoes' ? SHOES : 0,
      got: [],
    }));
    return { index, d, pieces, hurdle: text === 'hurdle' };
  });
  return rows.filter(r => r.d < RACE_M - 20);
}
