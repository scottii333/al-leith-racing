export type PushErrorCode =
  'not_configured' | 'endpoint_failed' | 'message_too_big';

// Fixed words per code: the phone's address and the provider's answer never reach a message or a log.
const MESSAGES: Record<PushErrorCode, string> = {
  not_configured: 'Push is not set up on this server',
  endpoint_failed: 'The push service refused this phone address',
  message_too_big: 'The push message is too big to send',
};

export class PushError extends Error {
  constructor(readonly code: PushErrorCode) {
    super(MESSAGES[code]);
    this.name = 'PushError';
  }
}

export type PushMessage = {
  title: string;
  body: string;
  // Small facts the app uses to open the right page on a tap; never text a person wrote.
  data: Record<string, string>;
};

// sent: SNS took it; dead: the phone is gone, so forget it. failed: SNS did not take it, so try again; unsure: it may have, so never send it again.
export type PushResult = 'sent' | 'dead' | 'failed' | 'unsure';

// The push service (Amazon SNS) sits behind this door, so tests swap in their own copy and never reach AWS.
export abstract class PushSender {
  abstract readonly configured: boolean;
  // The address SNS uses for one iPhone; asking again for the same phone gives the same address.
  abstract endpointFor(pushToken: string): Promise<string>;
  // Never throws for a failed delivery: the saved notification is the true record, a push is a courtesy.
  abstract send(endpoint: string, message: PushMessage): Promise<PushResult>;
  // Cleanup after the phone itself is forgotten. Never throws, so it cannot undo what the person asked for.
  abstract forget(endpoint: string): Promise<void>;

  // A phone that never got a push has no address there, so there is nothing to forget.
  async forgetAll(phones: { snsEndpoint: string | null }[]): Promise<void> {
    const endpoints = phones.flatMap((phone) => phone.snsEndpoint ?? []);
    await Promise.all(endpoints.map((endpoint) => this.forget(endpoint)));
  }
}

// Used when no application is set, so the server still starts in development and tests.
export class NoPushSender extends PushSender {
  readonly configured = false;

  endpointFor(): Promise<never> {
    return Promise.reject(new PushError('not_configured'));
  }

  send(): Promise<never> {
    return Promise.reject(new PushError('not_configured'));
  }

  forget(): Promise<void> {
    return Promise.resolve();
  }
}
