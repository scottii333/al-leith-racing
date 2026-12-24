import {
  PushSender,
  type PushMessage,
  type PushResult,
} from '../../src/push-sender/push-sender.js';

// Stands in for SNS: remembers every push, and answers per phone as the test says, so nothing leaves the computer.
export class FakePushSender extends PushSender {
  configured = true;
  readonly sent: { endpoint: string; message: PushMessage }[] = [];
  readonly forgotten: string[] = [];
  endpointsMade = 0;
  // Per endpoint: what the next send answers (default 'sent').
  readonly answers = new Map<string, PushResult>();

  endpointFor(pushToken: string): Promise<string> {
    this.endpointsMade++;
    return Promise.resolve(`endpoint:${pushToken}`);
  }

  send(endpoint: string, message: PushMessage): Promise<PushResult> {
    const answer = this.answers.get(endpoint) ?? 'sent';
    if (answer === 'sent') this.sent.push({ endpoint, message });
    return Promise.resolve(answer);
  }

  forget(endpoint: string): Promise<void> {
    this.forgotten.push(endpoint);
    return Promise.resolve();
  }

  pushesTo(pushToken: string) {
    return this.sent.filter((p) => p.endpoint === `endpoint:${pushToken}`);
  }
}
