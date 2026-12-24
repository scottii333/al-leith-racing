import { reloadAppAsync } from 'expo';
import Storage from 'expo-sqlite/kv-store';
import { I18nManager } from 'react-native';

import {
  matchLayoutToLanguage,
  needsReload,
  switchLanguage,
  wantsRightToLeft,
} from './use-language-direction';

import { forgetLayoutReload, saveLanguageChoice } from '@/lib/language-choice';

jest.mock('expo', () => ({ ...jest.requireActual<object>('expo'), reloadAppAsync: jest.fn() }));
jest.mock('expo-sqlite/kv-store', () => {
  const saved = new Map<string, string>();
  return {
    getItemSync: jest.fn((key: string) => saved.get(key) ?? null),
    setItemSync: jest.fn((key: string, value: string) => saved.set(key, value)),
    removeItemSync: jest.fn((key: string) => saved.delete(key)),
  };
});

describe('wantsRightToLeft', () => {
  it('runs right to left only for Arabic', () => {
    expect(wantsRightToLeft('ar', 'en')).toBe(true);
    expect(wantsRightToLeft('en', 'ar')).toBe(false);
    expect(wantsRightToLeft('phone', 'ar')).toBe(true);
    expect(wantsRightToLeft('phone', 'fr')).toBe(false);
  });
});

describe('needsReload', () => {
  it('reloads when English changes to Arabic, or back', () => {
    expect(needsReload(false, 'ar', 'en')).toBe(true);
    expect(needsReload(true, 'en', 'ar')).toBe(true);
  });

  it('applies at once when the reading direction stays the same', () => {
    expect(needsReload(false, 'phone', 'en')).toBe(false);
    expect(needsReload(false, 'en', 'en')).toBe(false);
    expect(needsReload(true, 'phone', 'ar')).toBe(false);
    expect(needsReload(true, 'ar', 'ar')).toBe(false);
  });

  it('reloads when "same as my phone" means Arabic but the layout is left to right', () => {
    expect(needsReload(false, 'phone', 'ar')).toBe(true);
  });
});

describe('switchLanguage', () => {
  it('turns right to left fully off for English, so an Arabic phone does not keep it turned', async () => {
    const allow = jest.spyOn(I18nManager, 'allowRTL');
    const force = jest.spyOn(I18nManager, 'forceRTL');
    // The test's layout starts right to left, as on a phone set to Arabic.
    Object.defineProperty(I18nManager, 'isRTL', { value: true, configurable: true });
    await switchLanguage('en', 'ar');
    expect(allow).toHaveBeenCalledWith(false);
    expect(force).toHaveBeenCalledWith(false);
  });
});

describe('matchLayoutToLanguage', () => {
  const layoutIs = (rightToLeft: boolean) =>
    Object.defineProperty(I18nManager, 'isRTL', { value: rightToLeft, configurable: true });
  const force = jest.spyOn(I18nManager, 'forceRTL');

  beforeEach(() => {
    jest.clearAllMocks();
    saveLanguageChoice('phone');
    forgetLayoutReload();
  });

  it('turns an Arabic phone right to left after an earlier English choice kept it left to right', () => {
    layoutIs(false);
    matchLayoutToLanguage('ar');
    expect(force).toHaveBeenCalledWith(true);
    expect(reloadAppAsync).toHaveBeenCalledTimes(1);
  });

  it('turns the layout back when the phone goes from Arabic to English', () => {
    layoutIs(true);
    matchLayoutToLanguage('en');
    expect(force).toHaveBeenCalledWith(false);
    expect(reloadAppAsync).toHaveBeenCalledTimes(1);
  });

  it('leaves the app alone when the layout already fits', () => {
    layoutIs(true);
    matchLayoutToLanguage('ar');
    layoutIs(false);
    matchLayoutToLanguage('en');
    matchLayoutToLanguage('fr');
    matchLayoutToLanguage(undefined);
    expect(force).not.toHaveBeenCalled();
    expect(reloadAppAsync).not.toHaveBeenCalled();
  });

  it('turns the layout left to right for the English words on a phone set to Hebrew', () => {
    layoutIs(true);
    matchLayoutToLanguage('he');
    expect(force).toHaveBeenCalledWith(false);
    expect(reloadAppAsync).toHaveBeenCalledTimes(1);
  });

  it('reloads once only when the phone never takes the new direction, but keeps asking for it', () => {
    layoutIs(false);
    for (let start = 0; start < 5; start += 1) matchLayoutToLanguage('ar');
    expect(reloadAppAsync).toHaveBeenCalledTimes(1);
    expect(force).toHaveBeenCalledTimes(5);
  });

  it('may reload again after the layout has fitted', () => {
    layoutIs(false);
    matchLayoutToLanguage('ar');
    layoutIs(true);
    matchLayoutToLanguage('ar');
    matchLayoutToLanguage('en');
    expect(reloadAppAsync).toHaveBeenCalledTimes(2);
  });

  it('does not reload when the note cannot be saved, so the next start turns the layout', () => {
    layoutIs(false);
    jest.mocked(Storage.setItemSync).mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    matchLayoutToLanguage('ar');
    expect(force).toHaveBeenCalledWith(true);
    expect(reloadAppAsync).not.toHaveBeenCalled();
  });
});
