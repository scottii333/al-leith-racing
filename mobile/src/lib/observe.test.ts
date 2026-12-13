import { Observe } from 'expo-observe';

import './observe';

jest.mock('expo-observe', () => ({
  Observe: { configure: jest.fn() },
  ObserveInteractiveMarker: () => null,
  ObserveRoot: { wrap: jest.fn() },
}));

const settings = () => jest.mocked(Observe.configure).mock.calls.at(0)?.[0] ?? {};

describe('observe settings', () => {
  it('switches on the screen timings as soon as the file loads', () => {
    expect(Observe.configure).toHaveBeenCalledTimes(1);
  });

  it('never sends a route key, which can name a member', () => {
    expect(settings().integrations?.['expo-router']).toEqual({ filteredParams: ['key'] });
  });

  it('leaves network traces off, so no addresses the app calls are recorded', () => {
    expect(settings().networkTraces).toBeUndefined();
  });
});
