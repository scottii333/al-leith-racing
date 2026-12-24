import { inviteMember } from '@/lib/api/invite-member';
import { loadMember, loadMembers } from '@/lib/api/members';
import { removeMember } from '@/lib/api/remove-member';
import { renameMember } from '@/lib/api/rename-member';
import { loadTrainerAccounts } from '@/lib/api/trainer-accounts';

import samples from '../../../../../backend/samples/members.json';

import { sampleBook, sampleId, samplePhoto } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const { ask, unread } = sampleBook(samples);

const photo = (person: number, n: number) => samplePhoto('profiles', person, n);
const owner = {
  id: sampleId(1),
  fullName: 'Olivia Owner',
  email: 'owner@example.test',
  role: 'owner',
  status: 'active',
  photoUrl: photo(1, 801),
};

describe('members, as our server answers them', () => {
  it('reads the accounts, one account and one that is gone', async () => {
    await expect(ask('the members', ({ call }) => loadMembers(call))).resolves.toEqual([
      {
        id: sampleId(4),
        fullName: 'Adam Admin',
        email: 'admin@example.test',
        role: 'system_admin',
        status: 'active',
        photoUrl: photo(4, 804),
      },
      {
        id: sampleId(5),
        fullName: 'Nadia Newcomer',
        email: 'newcomer@example.test',
        role: 'owner',
        status: 'invited',
      },
      owner,
      {
        id: sampleId(3),
        fullName: 'Tara Trainer',
        email: 'othertrainer@example.test',
        role: 'trainer',
        status: 'active',
      },
      {
        id: sampleId(2),
        fullName: 'Thomas Trainer',
        email: 'trainer@example.test',
        role: 'trainer',
        status: 'active',
        photoUrl: photo(2, 802),
      },
    ]);
    await expect(ask('one member', ({ call }) => loadMember(owner.id, call))).resolves.toEqual(
      owner,
    );
    await expect(
      ask('a member that is gone', ({ call }) => loadMember(sampleId(9), call)),
    ).resolves.toBeNull();
  });

  it('reads the trainer accounts', async () => {
    await expect(ask('trainer accounts', ({ call }) => loadTrainerAccounts(call))).resolves.toEqual(
      [
        { id: sampleId(3), name: 'Tara Trainer' },
        { id: sampleId(2), name: 'Thomas Trainer', photoUrl: photo(2, 802) },
      ],
    );
  });
});

describe('members, as our server takes them', () => {
  const details = {
    role: 'trainer',
    fullName: 'Ingrid Invited',
    email: 'ingrid@example.test',
  } as const;

  it('invites someone, and says when the email has an account', async () => {
    await expect(ask('invite a member', ({ call }) => inviteMember(details, call))).resolves.toBe(
      'sent',
    );
    await expect(
      ask('invite the same member again', ({ call }) => inviteMember(details, call)),
    ).resolves.toBe('taken');
  });

  it('corrects a name and removes access', async () => {
    const id = sampleId(5);
    await expect(
      ask('correct a name', ({ call }) => renameMember(id, 'Nadia Newman', call)),
    ).resolves.toBe('saved');
    await expect(ask('remove access', ({ call }) => removeMember(id, call))).resolves.toBe(
      'removed',
    );
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
