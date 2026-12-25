import { createServer, type ServerResponse } from 'node:http';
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
  const client = { send } as unknown as SNSClient;
  const sender = new SnsPushSender(APPLICATION, client, client);
  return { sender, send };
}

// An error as SNS answers it: with the answer's status.
const failing = (name: string, httpStatusCode = 400) =>
  Object.assign(new Error('boom'), { name, $metadata: { httpStatusCode } });

// A server on this computer in the place of SNS, which the SDK finds through its own setting.
async function fakeSns(answer: (response: ServerResponse) => void) {
  let requests = 0;
  const server = createServer((request, response) => {
    requests++;
    request.resume();
    request.on('end', () => answer(response));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  vi.stubEnv('AWS_ENDPOINT_URL_SNS', url);
  vi.stubEnv('AWS_ACCESS_KEY_ID', 'test');
  vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'test');
  vi.stubEnv('AWS_SESSION_TOKEN', '');
  vi.stubEnv('AWS_PROFILE', '');
  const close = () => {
    server.closeAllConnections();
    server.close();
  };
  return { url, close, requests: () => requests };
}

describe('SnsPushSender', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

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
  ])(
    'says "try again later" and never throws when SNS answers %s',
    async (name) => {
      const { sender } = make(failing(name));

      expect(await sender.send(ENDPOINT, MESSAGE)).toBe('failed');
    },
  );

  it('says "try again" only when SNS certainly did not take the push', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const answer = async (error: object) =>
      make(Object.assign(new Error('boom'), error)).sender.send(
        ENDPOINT,
        MESSAGE,
      );
    const never = {
      name: 'TimeoutError',
      message: 'the request socket did not establish a connection with it',
    };

    expect(await answer(failing('Throttling'))).toBe('failed');
    expect(await answer(failing('InternalErrorException', 503))).toBe('failed');
    expect(await answer({ code: 'ECONNREFUSED' })).toBe('failed');
    expect(await answer({ code: 'ENOTFOUND' })).toBe('failed');
    expect(await answer({ name: 'CredentialsProviderError' })).toBe('failed');
    expect(await answer(never)).toBe('failed');
    // Sent, then no clear answer: the phone may already have it.
    expect(await answer({ name: 'TimeoutError', code: 'ETIMEDOUT' })).toBe(
      'unsure',
    );
    expect(await answer({ name: 'TimeoutError', code: 'ECONNRESET' })).toBe(
      'unsure',
    );
    expect(await answer({ name: 'AbortError' })).toBe('unsure');
    // An answer that started as a success and could not be read.
    expect(await answer({ $metadata: { httpStatusCode: 200 } })).toBe('unsure');
  });

  it('writes why SNS refused a push, without the phone address or token', async () => {
    const logged = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const refused = Object.assign(
      new Error(
        `arn:aws:sts::123456789012:assumed-role/task/abc may not use ${ENDPOINT} or ${APPLICATION} for ${TOKEN}\nx-amz-security-token:FAKE`,
      ),
      {
        name: 'AuthorizationErrorException',
        $metadata: { httpStatusCode: 403 },
      },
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

  it('publishes once, even when SNS answers with an error', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const sns = await fakeSns((response) => response.writeHead(503).end());
    try {
      const sender = new SnsPushSender(APPLICATION);

      expect(await sender.send(ENDPOINT, MESSAGE)).toBe('failed');
      expect(sns.requests()).toBe(1);
    } finally {
      sns.close();
    }
  });

  it.each([
    ['never answers', () => undefined],
    [
      'never finishes its answer',
      (response: ServerResponse) => {
        response.writeHead(200);
        response.write('<PublishResponse');
      },
    ],
  ])(
    'ends a publish when SNS %s, and does not repeat it',
    async (_, answer) => {
      vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
      const sns = await fakeSns(answer);
      try {
        const sender = new SnsPushSender(
          APPLICATION,
          undefined,
          undefined,
          200,
        );

        expect(await sender.send(ENDPOINT, MESSAGE)).toBe('unsure');
        expect(sns.requests()).toBe(1);
      } finally {
        sns.close();
      }
    },
  );

  it('ends a try SNS never answers at the request limit, which the SDK only warns about by itself', async () => {
    const logged = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const sns = await fakeSns(() => undefined);
    const settings = snsSettings(APPLICATION);
    // The real settings with a shorter wait.
    const client = new SNSClient({
      ...settings,
      maxAttempts: 1,
      requestHandler: { ...settings.requestHandler, requestTimeout: 100 },
    });
    try {
      const sender = new SnsPushSender(APPLICATION, client, client);

      expect(await sender.send(ENDPOINT, MESSAGE)).toBe('unsure');
      expect(logged).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('TimeoutError'),
      );
    } finally {
      sns.close();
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
