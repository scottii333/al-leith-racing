import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Observe } from 'expo-observe';

import './observe';

jest.mock('expo-observe', () => ({
  Observe: { configure: jest.fn() },
  ObserveInteractiveMarker: () => null,
  ObserveRoot: { wrap: jest.fn() },
}));

/** Every name a page can be opened with: from its file name, such as [key], and from what it reads. */
function pageParams() {
  const pages = join(__dirname, '../app');
  return readdirSync(pages, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tsx'))
    .flatMap((file) => {
      const read = /useLocalSearchParams<\{([^}]*)\}>/.exec(
        readFileSync(join(pages, file), 'utf8'),
      );
      const inName = [...file.matchAll(/\[(\w+)\]/g)].map((match) => match[1]);
      const inCode = [...(read?.[1] ?? '').matchAll(/(\w+)\??:/g)].map((match) => match[1]);
      return [...inName, ...inCode];
    });
}

const settings = () => jest.mocked(Observe.configure).mock.calls.at(0)?.[0] ?? {};

describe('observe settings', () => {
  it('switches on the screen timings as soon as the file loads', () => {
    expect(Observe.configure).toHaveBeenCalledTimes(1);
  });

  it('never sends what a page was opened with, which can point at a person', () => {
    const { filteredParams } = settings().integrations?.['expo-router'] as {
      filteredParams: string[];
    };
    expect([...new Set(pageParams())].sort()).toEqual([...filteredParams].sort());
  });

  it('leaves network traces off, so no addresses the app calls are recorded', () => {
    expect(settings().networkTraces).toBeUndefined();
  });
});
