import { Logger } from '@nestjs/common';
import {
  CreatePlatformEndpointCommand,
  DeleteEndpointCommand,
  PublishCommand,
  SNSClient,
} from '@aws-sdk/client-sns';
import {
  PushError,
  PushSender,
  type PushMessage,
  type PushResult,
} from './push-sender.js';

// Apple refuses a push over 4096 bytes.
export const MAX_PAYLOAD_BYTES = 4096;

// SNS says these when the phone is gone: the app was removed, or Apple no longer knows the address.
const DEAD_ENDPOINT = new Set([
  'EndpointDisabledException',
  'NotFoundException',
]);

const nameOf = (error: unknown) => (error as { name?: string }).name;

const NEVER_CONNECTED = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ENETUNREACH',
  'EHOSTUNREACH',
]);

// True only when SNS certainly did not take the message: it refused, or nothing ever reached it. Anything less clear may already be on its way to the phone.
const notTaken = (error: unknown) => {
  const {
    name,
    code = '',
    message = '',
    $metadata,
  } = error as {
    name?: string;
    code?: string;
    message?: string;
    $metadata?: { httpStatusCode?: number };
  };
  return (
    ($metadata?.httpStatusCode ?? 0) >= 400 ||
    NEVER_CONNECTED.has(code) ||
    name === 'CredentialsProviderError' ||
    message.includes('did not establish a connection')
  );
};

// A permission fix needs to know whether SNS checked the application or a phone's address, so only that word stays of an address.
const kindOnly = (found: string) => {
  const kind = /^arn:[^:]*:sns:[^:]*:[^:]*:(app|endpoint)\//.exec(found)?.[1];
  return kind ? `…${kind}/…` : '…';
};

// Why SNS refused, for our log. Later lines can quote the whole signed request, and the first can name an address or token, so those never get in.
const reasonOf = (error: unknown) => {
  const { name = 'Error', message = '' } = error as Partial<Error>;
  const [firstLine = ''] = message.split('\n');
  return `${name}: ${firstLine.replace(/arn:\S+|[0-9a-f]{32,}/gi, kindOnly)}`;
};

export const snsSettings = (applicationArn: string) => ({
  // The region is part of the application's address, so no second setting can disagree with it.
  region: applicationArn.split(':')[3]!,
  maxAttempts: 2,
  // Without the last switch the SDK only warns and goes on waiting, and every later push waits behind that one call.
  requestHandler: {
    connectionTimeout: 3000,
    requestTimeout: 5000,
    throwOnRequestTimeout: true,
  },
});

// The application (made by hand in SNS) holds Apple's key, so this code never sees it. AWS access comes from the task role.
export class SnsPushSender extends PushSender {
  readonly configured = true;
  private readonly logger = new Logger(SnsPushSender.name);

  constructor(
    private readonly applicationArn: string,
    private readonly client = new SNSClient(snsSettings(applicationArn)),
    // A second try of a push SNS already took would show it twice, so publishing never tries again by itself.
    private readonly publisher = new SNSClient({
      ...snsSettings(applicationArn),
      maxAttempts: 1,
    }),
    // The two limits above stop counting once an answer starts; this one ends the whole call.
    private readonly giveUpMs = 10_000,
  ) {
    super();
  }

  private limit() {
    return { abortSignal: AbortSignal.timeout(this.giveUpMs) };
  }

  async endpointFor(pushToken: string): Promise<string> {
    try {
      const made = await this.client.send(
        new CreatePlatformEndpointCommand({
          PlatformApplicationArn: this.applicationArn,
          Token: pushToken,
        }),
        this.limit(),
      );
      if (!made.EndpointArn) throw new Error('no address');
      return made.EndpointArn;
    } catch (error) {
      this.logger.warn(`SNS made no phone address. ${reasonOf(error)}`);
      throw new PushError('endpoint_failed');
    }
  }

  async send(endpoint: string, message: PushMessage): Promise<PushResult> {
    const apns = JSON.stringify({
      aps: {
        alert: { title: message.title, body: message.body },
        sound: 'default',
      },
      ...message.data,
    });
    if (Buffer.byteLength(apns) > MAX_PAYLOAD_BYTES)
      throw new PushError('message_too_big');
    try {
      await this.publisher.send(
        new PublishCommand({
          TargetArn: endpoint,
          MessageStructure: 'json',
          Message: JSON.stringify({ default: message.body, APNS: apns }),
        }),
        this.limit(),
      );
      return 'sent';
    } catch (error) {
      if (DEAD_ENDPOINT.has(nameOf(error) ?? '')) return 'dead';
      if (notTaken(error)) {
        this.logger.warn(`SNS did not send a push. ${reasonOf(error)}`);
        return 'failed';
      }
      this.logger.warn(
        `SNS may have a push, so it is not sent again. ${reasonOf(error)}`,
      );
      return 'unsure';
    }
  }

  async forget(endpoint: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteEndpointCommand({ EndpointArn: endpoint }),
        this.limit(),
      );
    } catch (error) {
      // SNS keeps the phone's push address in it, and we promise that it goes with the account.
      this.logger.error(
        `SNS did not delete the endpoint ${endpoint}: delete it by hand. ${reasonOf(error)}`,
      );
    }
  }
}
