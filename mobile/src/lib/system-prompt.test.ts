import { launchImageLibraryAsync } from 'expo-image-picker';

import { turnOnBiometricUnlock, unlockWithBiometrics } from '@/lib/auth/biometric-unlock';
import { pickMedia, pickPhoto } from '@/lib/pick-photo';

import { duringSystemPrompt, systemPromptIsOpen } from './system-prompt';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  VideoExportPreset: {},
}));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: jest.fn() }));

describe('duringSystemPrompt', () => {
  it('is open until the prompt ends, and gives its answer back', async () => {
    let close = (_: string) => undefined as void;
    const prompt = duringSystemPrompt(() => new Promise<string>((resolve) => (close = resolve)));
    expect(systemPromptIsOpen()).toBe(true);
    close('yes');
    await expect(prompt).resolves.toBe('yes');
    expect(systemPromptIsOpen()).toBe(false);
  });

  it('is closed again when the prompt fails or cannot open', async () => {
    await expect(duringSystemPrompt(() => Promise.reject(new Error('no')))).rejects.toThrow('no');
    const broken = () => {
      throw new Error('cannot open');
    };
    await expect(duringSystemPrompt(broken)).rejects.toThrow('cannot open');
    expect(systemPromptIsOpen()).toBe(false);
  });

  it('stays open until the last of two prompts ends', async () => {
    const first = duringSystemPrompt(() => Promise.resolve());
    const second = duringSystemPrompt(() => new Promise((resolve) => setTimeout(resolve, 5)));
    await first;
    expect(systemPromptIsOpen()).toBe(true);
    await second;
    expect(systemPromptIsOpen()).toBe(false);
  });
});

describe('the phone’s own prompts this app opens', () => {
  let openMeanwhile: boolean[];
  const note = () => openMeanwhile.push(systemPromptIsOpen());
  const store = {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 5,
    canUseBiometricAuthentication: () => true,
    // Only a protected value makes the phone ask for the face.
    getItemAsync: async (_: string, options?: { requireAuthentication?: boolean }) => {
      if (options?.requireAuthentication) note();
      return 'unlock';
    },
    setItemAsync: async () => undefined,
    deleteItemAsync: async () => undefined,
  };

  beforeEach(() => {
    openMeanwhile = [];
    jest.mocked(launchImageLibraryAsync).mockImplementation(async () => {
      note();
      return { canceled: true, assets: null };
    });
  });

  it.each([
    ['Face ID to unlock', () => unlockWithBiometrics(store, 'Unlock', async () => undefined)],
    ['Face ID to turn it on', () => turnOnBiometricUnlock(store, 'Turn on', 'p1')],
    ['the photo picker', () => pickPhoto()],
    ['the picker for an update', () => pickMedia(5)],
  ])('count while open: %s', async (_, open) => {
    await open();
    expect(openMeanwhile).toEqual([true]);
    expect(systemPromptIsOpen()).toBe(false);
  });
});
