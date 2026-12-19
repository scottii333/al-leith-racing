import { translate, type MessageKey } from '@/i18n';

import { askWords, visibilityFailure } from './content-asks';

jest.mock('expo-sqlite/kv-store', () => ({ getItemSync: jest.fn(), setItemSync: jest.fn() }));
jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));

const t = (key: MessageKey, values?: Record<string, string>) => translate('en', key, values);

describe('askWords', () => {
  it('asks to hide a named trainer, as the canvas words it', () => {
    expect(askWords({ action: 'hide', kind: 'trainer', name: 'Karl Burke', t })).toEqual({
      title: 'Hide Karl Burke?',
      text: 'People can no longer see this trainer. You can restore it later.',
      confirm: 'Hide',
    });
  });

  it('asks to restore a horse and to bring back a win', () => {
    expect(askWords({ action: 'restore', kind: 'horse', name: 'Al Aseel', t }).title).toBe(
      'Restore Al Aseel?',
    );
    expect(askWords({ action: 'restore', kind: 'win', name: '', t })).toEqual({
      title: 'Bring back this win?',
      text: 'It shows in the app again.',
      confirm: 'Bring back',
    });
  });
});

describe('visibilityFailure', () => {
  it('names the horse a shown win still uses', () => {
    expect(
      visibilityFailure({ action: 'hide', kind: 'horse', name: 'Vercors', t }, 'horse_in_use'),
    ).toEqual({
      title: 'Cannot hide Vercors',
      text: 'A shown win uses this horse. Hide that win first.',
    });
  });

  it('gives a plain failure for every other problem', () => {
    expect(
      visibilityFailure({ action: 'hide', kind: 'horse', name: 'Al Aseel', t }, 'refused'),
    ).toEqual({
      title: 'Could not hide the horse',
      text: 'Our server did not accept this. Nothing was saved.',
    });
    expect(
      visibilityFailure({ action: 'restore', kind: 'win', name: '', t }, 'horse_hidden').title,
    ).toBe('Could not bring back the win');
  });
});
