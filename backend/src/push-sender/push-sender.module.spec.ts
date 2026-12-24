import { NoPushSender, PushError } from './push-sender.js';
import { pushSenderFor } from './push-sender.module.js';
import { SnsPushSender } from './sns-push-sender.js';

describe('pushSenderFor', () => {
  it('sends nothing, and says so, when no application is set', async () => {
    const sender = pushSenderFor(undefined);

    expect(sender).toBeInstanceOf(NoPushSender);
    expect(sender.configured).toBe(false);
    await expect(sender.endpointFor('x')).rejects.toBeInstanceOf(PushError);
    await expect(
      sender.send('e', { title: 't', body: 'b', data: {} }),
    ).rejects.toMatchObject({ code: 'not_configured' });
    // Forgetting a phone must work on a server without push too.
    await expect(sender.forget('e')).resolves.toBeUndefined();
  });

  it('uses SNS when the application is set', () => {
    const sender = pushSenderFor(
      'arn:aws:sns:eu-north-1:123456789012:app/APNS/alr-preview-ios',
    );

    expect(sender).toBeInstanceOf(SnsPushSender);
    expect(sender.configured).toBe(true);
  });
});
