import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminDisableUserCommand,
  AdminUserGlobalSignOutCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import {
  BadRequestException,
  ConflictException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  CognitoMemberAccounts,
  type CognitoClient,
} from './member-accounts.js';

const POOL = 'eu-north-1_testPool1';
const SUB = '10bc199c-1071-7077-1503-27a21402ba6e';

function named(name: string) {
  const error = new Error('refused');
  error.name = name;
  return error;
}

type Options = { abortSignal: AbortSignal };

function setUp(answer: (options: Options) => Promise<unknown>, limitMs = 50) {
  const send = vi.fn((_command: unknown, options: Options) => answer(options));
  const accounts = new CognitoMemberAccounts(
    POOL,
    { send } as unknown as CognitoClient,
    limitMs,
  );
  return { send, accounts };
}

// Like Cognito taking a call and never answering: only the time limit can end it.
const neverAnswers = ({ abortSignal }: Options) =>
  new Promise((_resolve, reject) =>
    abortSignal.addEventListener('abort', () => reject(abortSignal.reason)),
  );

describe('Cognito member accounts', () => {
  let log: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('makes the account without emailing, with the email marked as checked', async () => {
    const { send, accounts } = setUp(() =>
      Promise.resolve({
        User: { Attributes: [{ Name: 'sub', Value: SUB }] },
      }),
    );
    await expect(accounts.create('new@example.com')).resolves.toBe(SUB);
    const command = send.mock.calls[0]![0] as unknown as AdminCreateUserCommand;
    expect(command).toBeInstanceOf(AdminCreateUserCommand);
    expect(command.input).toEqual({
      UserPoolId: POOL,
      Username: 'new@example.com',
      UserAttributes: [
        { Name: 'email', Value: 'new@example.com' },
        { Name: 'email_verified', Value: 'true' },
      ],
      MessageAction: 'SUPPRESS',
    });
  });

  it('emails the invite only when asked, by email', async () => {
    const { send, accounts } = setUp(() => Promise.resolve({}));
    await accounts.sendInvite('new@example.com');
    const command = send.mock.calls[0]![0] as unknown as AdminCreateUserCommand;
    expect(command.input).toEqual({
      UserPoolId: POOL,
      Username: 'new@example.com',
      MessageAction: 'RESEND',
      DesiredDeliveryMediums: ['EMAIL'],
    });
  });

  it('deletes by the Cognito id, so it cannot touch another account with that email', async () => {
    const { send, accounts } = setUp(() => Promise.resolve({}));
    await accounts.delete(SUB);
    const command = send.mock.calls[0]![0] as unknown as AdminDeleteUserCommand;
    expect(command).toBeInstanceOf(AdminDeleteUserCommand);
    expect(command.input).toEqual({ UserPoolId: POOL, Username: SUB });
  });

  it('counts a Cognito account that is already gone as deleted, so a second try after a lost answer succeeds', async () => {
    const { accounts } = setUp(() =>
      Promise.reject(named('UserNotFoundException')),
    );
    await expect(accounts.delete(SUB)).resolves.toBeUndefined();
  });

  it('does not count a refusal to delete as deleted', async () => {
    const { accounts } = setUp(() =>
      Promise.reject(named('NotAuthorizedException')),
    );
    await expect(accounts.delete(SUB)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('answers 409 when Cognito already has the email', async () => {
    const { accounts } = setUp(() =>
      Promise.reject(named('UsernameExistsException')),
    );
    await expect(accounts.create('taken@example.com')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('answers 409 when Cognito will not send an invite again, because the password is already chosen', async () => {
    const { accounts } = setUp(() =>
      Promise.reject(named('UnsupportedUserStateException')),
    );
    await expect(accounts.sendInvite('in@example.com')).rejects.toMatchObject({
      status: 409,
      message: 'This member has already signed in',
    });
    expect(log).not.toHaveBeenCalled();
  });

  it('answers 503 for any other refusal, and logs only the reason, never the email', async () => {
    const { accounts } = setUp(() =>
      Promise.reject(named('NotAuthorizedException')),
    );
    await expect(accounts.create('who@example.com')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('NotAuthorizedException'),
    );
    expect(JSON.stringify(log.mock.calls)).not.toContain('who@example.com');
  });

  it('answers 503 when Cognito gives no account id', async () => {
    const { accounts } = setUp(() => Promise.resolve({ User: {} }));
    await expect(accounts.create('new@example.com')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('gives up on a call Cognito never answers, so the save is not held open', async () => {
    const { accounts } = setUp(neverAnswers, 20);
    const started = Date.now();
    await expect(
      accounts.sendInvite('slow@example.com'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(Date.now() - started).toBeLessThan(1_000);
  });

  it('answers 400 when Cognito refuses the email itself', async () => {
    const { accounts } = setUp(() =>
      Promise.reject(named('InvalidParameterException')),
    );
    await expect(accounts.create('odd@example.com')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('disables an account and ends its sessions, by its Cognito id', async () => {
    const { send, accounts } = setUp(() => Promise.resolve({}));
    await accounts.disable(SUB);
    await accounts.signOutEverywhere(SUB);
    const [first, second] = send.mock.calls.map((call) => call[0]);
    expect(first).toBeInstanceOf(AdminDisableUserCommand);
    expect(second).toBeInstanceOf(AdminUserGlobalSignOutCommand);
    expect((first as AdminDisableUserCommand).input).toEqual({
      UserPoolId: POOL,
      Username: SUB,
    });
  });

  it('tries both steps of ending access, never throws, and names the account when one fails', async () => {
    const { send, accounts } = setUp((_options) =>
      send.mock.calls.length === 1
        ? Promise.reject(named('InternalErrorException'))
        : Promise.resolve({}),
    );
    await expect(accounts.endAccess(SUB)).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining(`did not disable the removed account ${SUB}`),
    );
  });
});
