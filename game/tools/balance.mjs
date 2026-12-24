// Rides many races without pictures to see how fair the game is: a player who does nothing should lose, a good one should win.
import { Race, STEP } from '../js/rules.js';
const kinds = {
  'does nothing': null,
  'new player': { err: 0.5, late: 0.5 },
  'average player': { err: 0.25, late: 0.25 },
  'good player': { err: 0.08, late: 0.06 },
  'perfect player': { err: 0, late: 0 },
};
const N = +(process.argv[2] || 200);
for (const level of [1, 1.03, 1.06])
  for (const [name, auto] of Object.entries(kinds)) {
    const places = [0, 0, 0, 0, 0];
    let time = 0,
      hits = 0,
      gap = 0,
      shoes = 0;
    for (let seed = 0; seed < N; seed++) {
      const race = new Race({ seed, auto, level });
      race.rnd = (() => {
        let a = seed * 31 + 7;
        return () => (a = (a * 16807 + 1) % 2147483647) / 2147483647;
      })();
      race.go();
      for (let i = 0; i < 60 * 120 && !(race.over && race.finishers === 5); i++) race.step();
      const p = race.player;
      places[p.place - 1]++;
      time += p.finish;
      hits += p.hits;
      shoes += p.shoes;
      gap += race.order[1].finish - race.order[0].finish;
    }
    console.log(
      `level ${level} ${name.padEnd(15)} places ${places
        .map(p => Math.round((p / N) * 100) + '%')
        .join(' ')
        .padEnd(
          24,
        )} time ${(time / N).toFixed(1)}s hits ${(hits / N).toFixed(1)} shoes ${(shoes / N).toFixed(0)} winning gap ${(gap / N).toFixed(2)}s`,
    );
  }
