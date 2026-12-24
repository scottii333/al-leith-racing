// Members' things must not stay on a phone nobody is signed in on, and must stay for a member.
import { startSession, endSession } from '@/lib/session';

const MARK = 'member.may-have-left-copies';
const mockPhone = {
  plain: new Map<string, string>(),
  pickedFiles: true,
  nobody: true,
  folderBroken: false,
  cleared: true,
  storageBroken: false,
};
const mockClear = jest.fn(() => Promise.resolve(mockPhone.cleared));
const mockDismiss = jest.fn(() => Promise.resolve());

jest.mock('expo-image', () => ({
  Image: { clearMemoryCache: () => mockClear(), clearDiskCache: () => mockClear() },
}));
jest.mock('expo-notifications', () => ({ dismissAllNotificationsAsync: () => mockDismiss() }));
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache' },
  Directory: class {
    path: string;
    constructor(parent: string, name: string) {
      this.path = `${parent}/${name}`;
    }
    get exists() {
      return this.path === 'cache/ImagePicker' && mockPhone.pickedFiles;
    }
    delete() {
      if (mockPhone.folderBroken) throw new Error('folder is broken');
      mockPhone.pickedFiles = false;
    }
  },
}));
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => {
      if (mockPhone.storageBroken) throw new Error('storage is broken');
      return mockPhone.plain.get(key) ?? null;
    },
    setItemSync: (key: string, value: string) => {
      if (mockPhone.storageBroken) throw new Error('storage is broken');
      mockPhone.plain.set(key, value);
    },
    removeItemSync: (key: string) => void mockPhone.plain.delete(key),
  },
}));
jest.mock('@/lib/auth', () => ({ nobodyIsSignedIn: () => Promise.resolve(mockPhone.nobody) }));

const { followSignIn } = jest.requireActual<typeof import('./forget-member')>('./forget-member');

beforeEach(() => {
  endSession();
  jest.clearAllMocks();
  Object.assign(mockPhone, {
    plain: new Map([[MARK, 'yes']]),
    pickedFiles: true,
    nobody: true,
    folderBroken: false,
    cleared: true,
    storageBroken: false,
  });
});

describe("members' things on this phone", () => {
  it('go at sign-out: photos shown, files picked for an update, and notifications', async () => {
    mockPhone.plain.clear();
    await followSignIn(true, true);
    expect(mockPhone.plain.has(MARK)).toBe(true);
    await followSignIn(true, false);
    expect(mockClear).toHaveBeenCalledTimes(2);
    expect(mockPhone.pickedFiles).toBe(false);
    expect(mockDismiss).toHaveBeenCalledTimes(1);
    expect(mockPhone.plain.has(MARK)).toBe(false);
  });

  it('go at the next start when the sign-in ended while the app was closed', async () => {
    await followSignIn(false, false);
    expect(mockClear).not.toHaveBeenCalled();
    await followSignIn(true, false);
    expect(mockClear).toHaveBeenCalledTimes(2);
  });

  it('stay while the member is only offline or behind Face ID', async () => {
    mockPhone.nobody = false;
    await followSignIn(true, false);
    expect(mockClear).not.toHaveBeenCalled();
    expect(mockPhone.pickedFiles).toBe(true);
  });

  it('are not looked for on a phone where nobody ever signed in', async () => {
    mockPhone.plain.clear();
    await followSignIn(true, false);
    expect(mockClear).not.toHaveBeenCalled();
  });

  it('are tried again at the next start when the phone could not clear them', async () => {
    mockPhone.cleared = false;
    await followSignIn(true, false);
    expect(mockPhone.plain.has(MARK)).toBe(true);
    mockClear.mockRejectedValueOnce(new Error('no room'));
    await expect(followSignIn(true, false)).resolves.toBeUndefined();
    expect(mockPhone.plain.has(MARK)).toBe(true);
  });

  it('go as far as they can when one part fails, and the mark stays', async () => {
    mockPhone.folderBroken = true;
    await followSignIn(true, false);
    expect(mockClear).toHaveBeenCalledTimes(2);
    expect(mockDismiss).toHaveBeenCalledTimes(1);
    expect(mockPhone.plain.has(MARK)).toBe(true);
  });

  it('keep their mark when someone signs in while they are being cleared', async () => {
    mockClear.mockImplementationOnce(() => {
      startSession({ role: 'owner', userId: 'p3' });
      return Promise.resolve(true);
    });
    await followSignIn(true, false);
    expect(mockPhone.plain.has(MARK)).toBe(true);
  });

  it('are cleared even when the phone cannot read its own mark', async () => {
    mockPhone.storageBroken = true;
    await expect(followSignIn(true, true)).resolves.toBeUndefined();
    await followSignIn(true, false);
    expect(mockClear).toHaveBeenCalledTimes(2);
  });
});
