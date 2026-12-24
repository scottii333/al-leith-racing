import { sessionFromProfile } from '@/lib/auth/profile';
import { ownPhotoAfter } from '@/lib/change-photo';
import { getSession } from '@/lib/session';

import choices from '../../../../../backend/samples/choices.json';
import samples from '../../../../../backend/samples/me.json';

import { sampleBook, sampleId, samplePhoto } from './sample-book';
import { photoOf } from './sample-changes';

const mockCallApi = jest.fn();
const mockProof = {
  signIn: () => Promise.resolve({ isSignedIn: true }),
  fetchAuthSession: () => Promise.resolve({ tokens: { accessToken: 'a-fresh-pass' } }),
  signOut: () => Promise.resolve(),
};

jest.mock('@/lib/api/our-api', () => ({ callApi: (...args: unknown[]) => mockCallApi(...args) }));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.test' }));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: jest.fn(), uploadFile: jest.fn() }));
jest.mock('@/lib/auth/cognito', () => ({
  signInWithCognito: () => Promise.resolve('signed-in'),
  getProofAuth: () => mockProof,
}));
jest.mock('expo-secure-store', () => ({ getItemAsync: () => Promise.resolve(null) }));

// Loaded after the mocks above, so the code talks to the fake Cognito and to the samples.
const { agreeToCommunityRules, signIn } =
  jest.requireActual<typeof import('@/lib/auth')>('@/lib/auth');
const { deleteOwnAccount } = jest.requireActual<typeof import('@/lib/auth/delete-account')>(
  '@/lib/auth/delete-account',
);

const book = sampleBook(samples);
const { answerOf, ask } = book;

describe('me, as our server answers it', () => {
  it.each([
    ['me, an owner', 'owner', 1, 'Olivia Owner'],
    ['me, a trainer', 'trainer', 2, 'Thomas Trainer'],
    ['me, the system admin', 'system_admin', 4, 'Adam Admin'],
  ])('reads %s', (name, role, id, fullName) => {
    expect(sessionFromProfile(answerOf(name))).toEqual({
      kind: 'member',
      profileId: sampleId(id),
      session: {
        role,
        fullName,
        userId: sampleId(id),
        photoUrl: samplePhoto('profiles', id, 800 + id),
        rulesToAccept: false,
      },
    });
  });
});

describe('me, as our server takes it', () => {
  it('signs in, then agrees to the rules', async () => {
    const agreed = await ask(
      ['me, before agreeing to the rules', 'agree to the rules'],
      async ({ call }) => {
        mockCallApi.mockImplementation(call);
        await signIn('newcomer@example.test', 'a-password');
        expect(getSession()?.rulesToAccept).toBe(true);
        return agreeToCommunityRules(choices.communityRulesVersion);
      },
    );
    expect(agreed).toBeUndefined();
    expect(getSession()).toEqual({
      role: 'owner',
      userId: sampleId(5),
      fullName: 'Nadia Newcomer',
      rulesToAccept: false,
    });
  });

  it('sets and removes the photo', async () => {
    const result = await photoOf(book, 'my photo', { kind: 'me' });
    expect(ownPhotoAfter(result)).toBe(samplePhoto('profiles', 2, 901));
  });

  it('deletes the account', async () => {
    const leave = () => Promise.resolve();
    await expect(
      ask(['me, an owner', 'delete my account'], ({ call, fetch }) => {
        mockCallApi.mockImplementation(call);
        globalThis.fetch = fetch;
        return deleteOwnAccount('a-password', leave);
      }),
    ).resolves.toBe('deleted');
  });
});

it('reads every sample', () => expect(book.unread()).toEqual([]));
