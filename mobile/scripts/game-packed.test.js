const { execFileSync } = require('child_process');
const { join } = require('path');

describe('the game inside the app', () => {
  // A test and not a script in package.json: a new script there would cut installed apps off from updates.
  it('is packed from the newest game files', () => {
    const answer = execFileSync('node', [join(__dirname, 'check-game.mjs')], { encoding: 'utf8' });
    expect(answer).toContain('newest game');
  });
});
