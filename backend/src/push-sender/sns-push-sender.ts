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

// The application (made by hand in SNS) holds Apple's key, so this code never sees it. AWS access comes from the task role.
export class SnsPushSender extends PushSender {
  readonly configured = true;
  private readonly logger = new Logger(SnsPushSender.name);

  constructor(
    private readonly applicationArn: string,
    private readonly client = new SNSClient({
      // The region is part of the application's address, so no second setting can disagree with it.
      region: applicationArn.split(':')[3]!,
      maxAttempts: 2,
      requestHandler: { connectionTimeout: 3000, requestTimeout: 5000 },
    }),
  ) {
    super();
  }

  async endpointFor(pushToken: string): Promise<string> {
    try {
      const made = await this.client.send(
        new CreatePlatformEndpointCommand({
          PlatformApplicationArn: this.applicationArn,
          Token: pushToken,
        }),
      );
      if (!made.EndpointArn) throw new Error('no address');
      return made.EndpointArn;
    } catch {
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
      await this.client.send(
        new PublishCommand({
          TargetArn: endpoint,
          MessageStructure: 'json',
          Message: JSON.stringify({ default: message.body, APNS: apns }),
        }),
      );
      return 'sent';
    } catch (error) {
      return DEAD_ENDPOINT.has(nameOf(error) ?? '') ? 'dead' : 'failed';
    }
  }

  async forget(endpoint: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteEndpointCommand({ EndpointArn: endpoint }),
      );
    } catch {
      // SNS keeps the phone's push address in it, and we promise that it goes with the account.
      this.logger.error(
        `SNS did not delete the endpoint ${endpoint}: delete it by hand`,
      );
    }
  }
}
