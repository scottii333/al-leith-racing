import { I18nManager } from 'react-native';

import { needsReload, switchLanguage, wantsRightToLeft } from './use-language-direction';

jest.mock('expo', () => ({ ...jest.requireActual<object>('expo'), reloadAppAsync: jest.fn() }));
jest.mock('expo-sqlite/kv-store', () => ({ getItemSync: jest.fn(), setItemSync: jest.fn() }));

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
