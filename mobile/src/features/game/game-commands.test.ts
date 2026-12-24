import { awayCommand, roomCommand, STEP_BACK } from './game-commands';

/** Runs a command the way the game's page does. */
function run(command: string, alrGame: object | undefined, postMessage = jest.fn()) {
  new Function('window', command)({ alrGame, ReactNativeWebView: { postMessage } });
  return postMessage;
}

describe('what the app tells the game', () => {
  it('pauses the race when the app is left, and says when it is back', () => {
    const away = jest.fn();
    run(awayCommand(true), { away });
    run(awayCommand(false), { away });
    expect(away.mock.calls).toEqual([[true], [false]]);
  });

  it('gives whole sizes for the notch and the phone’s own bar', () => {
    const room = jest.fn();
    run(roomCommand({ top: 0, right: 59.4, bottom: 21, left: -1 }), { room });
    expect(room).toHaveBeenCalledWith(0, 59, 21, 0);
  });

  it('steps back in the game, or closes it when the game has not started', () => {
    const back = jest.fn();
    expect(run(STEP_BACK, { back })).not.toHaveBeenCalled();
    expect(back).toHaveBeenCalledTimes(1);
    expect(run(STEP_BACK, undefined)).toHaveBeenCalledWith('{"type":"close"}');
  });

  it('does nothing before the game has started', () => {
    expect(() => {
      run(awayCommand(true), undefined);
      run(roomCommand({ top: 0, right: 0, bottom: 0, left: 0 }), undefined);
    }).not.toThrow();
  });
});
