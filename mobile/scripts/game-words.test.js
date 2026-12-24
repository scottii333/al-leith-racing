const { readFileSync } = require('fs');
const { join } = require('path');

const read = (path) => readFileSync(join(__dirname, '..', path), 'utf8');

/** The game is a web page of its own, so its words are read out of its file. */
function wordsOfTheGame() {
  const list = read('../game/js/words.js').match(/^const WORDS = (\{[\s\S]*?\n\});/m)[1];
  return new Function(`return ${list}`)();
}

describe.each(['en', 'ar'])('the Game tab in %s', (language) => {
  const game = wordsOfTheGame()[language];
  const { game: tab } = JSON.parse(read(`src/messages/${language}.json`));

  it('explains the moves with the game’s own words', () => {
    expect(tab.how).toBe(game.how);
    expect(tab.steps).toEqual({
      lane: { title: game.lane, note: game.laneHow },
      jump: { title: game.jump, note: game.jumpHow },
      boost: { title: game.boost, note: game.boostHow },
    });
  });

  it('names the race as the game does', () => {
    const metres = read('../game/js/track.js').match(/RACE_M = (\d+)/)[1];
    expect(tab.distance).toBe(game.metres.replace('{n}', metres));
    expect(tab.surface).toBe(game.turf);
    expect(tab.runners).toBe(game.runners);
    expect(tab.best).toBe(game.best.replace('{t}', '{time}'));
  });
});
