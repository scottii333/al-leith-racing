import * as GlassEffect from 'expo-glass-effect';
import { Platform } from 'react-native';

import { canDrawGlass } from './use-liquid-glass';

jest.mock('expo-glass-effect', () => ({
  isLiquidGlassAvailable: jest.fn(),
  isGlassEffectAPIAvailable: jest.fn(),
}));

const liquidGlass = GlassEffect.isLiquidGlassAvailable as jest.Mock;
const glassApi = GlassEffect.isGlassEffectAPIAvailable as jest.Mock;

function setPhone(os: 'ios' | 'android', hasGlass: boolean) {
  Platform.OS = os;
  liquidGlass.mockReturnValue(hasGlass);
  glassApi.mockReturnValue(hasGlass);
}

describe('canDrawGlass', () => {
  it('is true on an iPhone with iOS 26 or newer', () => {
    setPhone('ios', true);
    expect(canDrawGlass(false)).toBe(true);
  });

  it('is false on an iPhone older than iOS 26', () => {
    setPhone('ios', false);
    expect(canDrawGlass(false)).toBe(false);
  });

  it('is false when Reduce Transparency is on', () => {
    setPhone('ios', true);
    expect(canDrawGlass(true)).toBe(false);
  });

  it('is false on Android', () => {
    setPhone('android', true);
    expect(canDrawGlass(false)).toBe(false);
  });
});
