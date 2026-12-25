import { Alert, type AlertButton } from 'react-native';

import { translate } from '@/i18n';
import type { InviteAgainResult } from '@/lib/api/invite-again';
import type { Account } from '@/lib/api/members';
import { getToast, hideToast } from '@/lib/toast';

import { askInviteAgain, PROBLEM_WORDS } from './invite-again';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const t: Parameters<typeof askInviteAgain>[0] = (key, values) => translate('en', key, values);
const sam: Account = {
  id: '01900000-0000-7000-8000-00000000000d',
  fullName: 'Sam Harper',
  email: 'sam.harper@example.com',
  role: 'trainer',
  status: 'invited',
};
const answering = (result: InviteAgainResult) => jest.fn().mockResolvedValue(result);

/** Taps a button on the last alert shown. */
function tap(text: string) {
  const buttons = (alert.mock.lastCall?.[2] ?? []) as AlertButton[];
  const button = buttons.find((item) => item.text === text);
  if (!button?.onPress) throw new Error(`No "${text}" button`);
  button.onPress();
}

beforeEach(() => alert.mockClear());
afterEach(() => hideToast());

describe('askInviteAgain', () => {
  it('asks first with the email, and sends nothing on Cancel or when dismissed', async () => {
    const send = answering('sent');
    const cancelled = askInviteAgain(t, sam, send);
    expect(alert.mock.lastCall?.slice(0, 2)).toEqual([
      'Send the invite again to sam.harper@example.com?',
      'Sam Harper gets a new 7-day temporary password by email. The old one stops working.',
    ]);
    tap('Cancel');
    await cancelled;
    const dismissed = askInviteAgain(t, sam, send);
    alert.mock.lastCall?.[3]?.onDismiss?.();
    await dismissed;
    expect(send).not.toHaveBeenCalled();
    expect(getToast()).toBeUndefined();
  });

  it('sends by the account id and says so in a toast', async () => {
    const send = answering('sent');
    const sending = askInviteAgain(t, sam, send);
    tap('Send');
    await sending;
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(sam.id);
    expect(getToast()).toMatchObject({ text: 'Invite sent again', tone: 'done' });
    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('says why when nothing was sent, and never shows it as done', async () => {
    for (const [result, words] of [
      ['signed-in', 'This member has already signed in.'],
      ['refused', 'Our server refused this invite. Nothing was sent.'],
      ['unavailable', 'Not available right now. Try again soon.'],
    ] as const) {
      const sending = askInviteAgain(t, sam, answering(result));
      tap('Send');
      await sending;
      expect(alert.mock.lastCall).toEqual([words, undefined, [{ text: 'OK' }]]);
      expect(getToast()).toBeUndefined();
    }
  });

  it('has words in both languages for every problem', () => {
    for (const key of Object.values(PROBLEM_WORDS))
      for (const language of ['en', 'ar'] as const) expect(translate(language, key)).not.toBe(key);
  });
});
