import { registerPhone, unregisterPhone } from '@/lib/api/devices';

import samples from '../../../../../backend/samples/devices.json';

import { sampleBook } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/api/public-api', () => ({ callVisitor: jest.fn() }));
jest.mock('@/lib/api/install-key', () => ({ installKey: jest.fn() }));

const { ask, unread } = sampleBook(samples);

const pushToken = 'a1'.repeat(32);
const phone = { pushToken, language: 'ar' } as const;
const installKey = () => Promise.resolve('b2'.repeat(32));

describe('phones, as our server takes them', () => {
  it.each([
    ['a phone with no account', false],
    ["a member's phone", true],
  ])('tells our server about %s', async (name, signedIn) => {
    await expect(
      ask(name, ({ call, callVisitor }) =>
        registerPhone(phone, signedIn, { member: call, visitor: callVisitor, installKey }),
      ),
    ).resolves.toBe(true);
  });

  it.each([
    ["forget a member's phone", true],
    ['forget a phone with no account', false],
  ])('asks our server to %s', async (name, signedIn) => {
    await expect(
      ask(name, ({ call, callVisitor }) =>
        unregisterPhone(pushToken, signedIn, { member: call, visitor: callVisitor, installKey }),
      ),
    ).resolves.toBe(true);
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
