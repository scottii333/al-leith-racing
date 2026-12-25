import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Logger } from '@nestjs/common';
import {
  CreatePlatformEndpointCommand,
  DeleteEndpointCommand,
  PublishCommand,
  SNSClient,
} from '@aws-sdk/client-sns';
import { PushError } from './push-sender.js';
import {
  MAX_PAYLOAD_BYTES,
  SnsPushSender,
  snsSettings,
} from './sns-push-sender.js';

const APPLICATION =
  'arn:aws:sns:eu-north-1:123456789012:app/APNS/alr-preview-ios';
const ENDPOINT =
  'arn:aws:sns:eu-north-1:123456789012:endpoint/APNS/alr-preview-ios/abc';
const TOKEN = 'a'.repeat(64);
const MESSAGE = {
  title: 'Al Leith Racing',
  body: 'New comment on your update',
  data: { kind: 'newComment', updateId: 'u1' },
};

function make(result: object = {}) {
  const send = vi.fn(async (_command: unknown) => {
    if (result instanceof Error) throw result;
    return result;
  });
  const sender = new SnsPushSender(APPLICATION, {
    send,
  } as unknown as SNSClient);
  return { sender, send };
}

const failing = (name: string) => Object.assign(new Error('boom'), { name });

describe('SnsPushSender', () => {
  it('asks SNS for the phone address with the application and the token, and nothing about the person', async () => {
    const { sender, send } = make({ EndpointArn: ENDPOINT });

    expect(await sender.endpointFor(TOKEN)).toBe(ENDPOINT);
    const command = send.mock.calls[0]![0] as CreatePlatformEndpointCommand;
    expect(command).toBeInstanceOf(CreatePlatformEndpointCommand);
    expect(command.input).toEqual({
      PlatformApplicationArn: APPLICATION,
      Token: TOKEN,
    });
  });

  it('says only fixed words when SNS refuses the address, never the token', async () => {
    const { sender } = make(failing('InvalidParameterException'));

    const error = await sender.endpointFor(TOKEN).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(PushError);
    expect((error as PushError).code).toBe('endpoint_failed');
    expect(String((error as PushError).message)).not.toContain(TOKEN);
  });

  it('refuses an answer with no address', async () => {
    const { sender } = make({});

    await expect(sender.endpointFor(TOKEN)).rejects.toMatchObject({
      code: 'endpoint_failed',
    });
  });

  it('sends the words in the shape Apple reads, to that one phone', async () => {
    const { sender, send } = make();

    expect(await sender.send(ENDPOINT, MESSAGE)).toBe('sent');
    const command = send.mock.calls[0]![0] as PublishCommand;
    expect(command).toBeInstanceOf(PublishCommand);
    expect(command.input.TargetArn).toBe(ENDPOINT);
    expect(command.input.MessageStructure).toBe('json');
    const outer = JSON.parse(command.input.Message!) as Record<string, string>;
    expect(outer.default).toBe(MESSAGE.body);
    expect(JSON.parse(outer.APNS!)).toEqual({
      aps: {
        alert: { title: MESSAGE.title, body: MESSAGE.body },
        sound: 'default',
      },
      kind: 'newComment',
      updateId: 'u1',
    });
  });

  it.each(['EndpointDisabledException', 'NotFoundException'])(
    'says the phone is gone when SNS answers %s',
    async (name) => {
      const { sender } = make(failing(name));

      expect(await sender.send(ENDPOINT, MESSAGE)).toBe('dead');
    },
  );

  it.each([
    'ThrottledException',
    'InternalErrorException',
    'InvalidParameterException',
    'TimeoutError',
  ])(
    'says "try again later" and never throws when SNS answers %s',
    async (name) => {
      const { sender } = make(failing(name));

      expect(await sender.send(ENDPOINT, MESSAGE)).toBe('failed');
    },
  );

  it('writes why SNS refused a push, without the phone address or token', async () => {
    const logged = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const refused = Object.assign(
      new Error(
        `arn:aws:sts::123456789012:assumed-role/task/abc may not use ${ENDPOINT} or ${APPLICATION} for ${TOKEN}\nx-amz-security-token:FAKE`,
      ),
      { name: 'AuthorizationErrorException' },
    );
    // Whether it was the application or a phone's address stays, for a permission fix; the account and ids do not.
    const why =
      'AuthorizationErrorException: … may not use …endpoint/… or …app/… for …';

    expect(await make(refused).sender.send(ENDPOINT, MESSAGE)).toBe('failed');
    await make(refused)
      .sender.endpointFor(TOKEN)
      .catch(() => undefined);

    expect(logged.mock.calls).toEqual([
      [`SNS did not send a push. ${why}`],
      [`SNS made no phone address. ${why}`],
    ]);
    logged.mockRestore();
  });

  it('gives up a call SNS never answers, so later pushes do not wait behind it', async () => {
    const silent = createServer(() => undefined);
    await new Promise<void>((done) => silent.listen(0, '127.0.0.1', done));
    const settings = snsSettings(APPLICATION);
    // The real settings with a shorter wait, pointed at a server on this computer that never answers.
    const client = new SNSClient({
      ...settings,
      maxAttempts: 1,
      requestHandler: { ...settings.requestHandler, requestTimeout: 100 },
      endpoint: `http://127.0.0.1:${(silent.address() as AddressInfo).port}`,
      credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
    });
    const logged = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      const sender = new SnsPushSender(APPLICATION, client);

      expect(await sender.send(ENDPOINT, MESSAGE)).toBe('failed');
      expect(logged).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('TimeoutError'),
      );
    } finally {
      logged.mockRestore();
      silent.closeAllConnections();
      silent.close();
    }
  });

  it('refuses a push bigger than Apple takes, and sends nothing', async () => {
    const { sender, send } = make();
    const big = { ...MESSAGE, body: 'x'.repeat(MAX_PAYLOAD_BYTES) };

    await expect(sender.send(ENDPOINT, big)).rejects.toMatchObject({
      code: 'message_too_big',
    });
    expect(send).not.toHaveBeenCalled();
  });

  it('deletes the phone address, and names one it could not delete without failing', async () => {
    const ok = make();
    await ok.sender.forget(ENDPOINT);
    const command = ok.send.mock.calls[0]![0] as DeleteEndpointCommand;
    expect(command).toBeInstanceOf(DeleteEndpointCommand);
    expect(command.input).toEqual({ EndpointArn: ENDPOINT });

    const logged = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const down = make(failing('InternalErrorException'));
    await expect(down.sender.forget(ENDPOINT)).resolves.toBeUndefined();
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      `SNS did not delete the endpoint ${ENDPOINT}: delete it by hand. InternalErrorException: boom`,
    );
    logged.mockRestore();
  });

  it('forgets every phone that has an address, and no other', async () => {
    const { sender, send } = make();
    await sender.forgetAll([
      { snsEndpoint: 'e1' },
      { snsEndpoint: null },
      { snsEndpoint: 'e2' },
    ]);
    const asked = send.mock.calls.map(
      ([command]) => (command as DeleteEndpointCommand).input.EndpointArn,
    );
    expect(asked).toEqual(['e1', 'e2']);
  });
});
