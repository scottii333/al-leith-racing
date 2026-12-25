import { Annotations } from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import { deployNames } from './deploy-names.js';
import type { EnvironmentConfig } from './load-config.js';

export const FIRST_IMAGE_TAG = 'bootstrap';
/** The word that says: this part is left out on purpose. */
export const LEFT_OUT = 'none';

// An error on the api stack stops only a command that builds that stack, so the other stacks need none of these values.
function stop(stack: Construct, id: string, message: string) {
  Annotations.of(stack).addError(
    `${id} ${message} See infra/README.md, "The values of the api stack".`,
  );
}

// An empty value is a shell variable that was never filled in, so it counts as forgotten.
function given(stack: Construct, id: string): string | undefined {
  const value: unknown = stack.node.tryGetContext(id);
  return value === undefined || value === '' ? undefined : String(value);
}

/** The tag of the image the tasks start from: the one that runs now, or "bootstrap" before the first server. GitHub changes the image outside this code, so without the value a deploy would put an old one back. */
export function serverImageTag(
  stack: Construct,
  config: EnvironmentConfig,
  withServer: boolean,
): string {
  const value = given(stack, 'serverImage');
  if (value === undefined) {
    // The very first deploy has no server yet, so there is no image to protect.
    if (withServer)
      stop(
        stack,
        'serverImage',
        `is missing, so this deploy could put an old server back. Give the image that runs now, or -c serverImage=${FIRST_IMAGE_TAG} only when the place has no server yet.`,
      );
    return FIRST_IMAGE_TAG;
  }
  if (value === FIRST_IMAGE_TAG) return FIRST_IMAGE_TAG;

  const store = `${config.account}.dkr.ecr.${config.region}.amazonaws.com/${deployNames(config).repository}:`;
  const tag = value.startsWith(store) ? value.slice(store.length) : '';
  if (!/^\w[\w.-]{0,127}$/.test(tag))
    throw new Error(
      `serverImage must be the full address of an image of this place, like <account>.dkr.ecr.${config.region}.amazonaws.com/${deployNames(config).repository}:<tag>, or the word ${FIRST_IMAGE_TAG}.`,
    );
  return tag;
}

export interface OptionalParts {
  /** The certificate of our own address. */
  certificateArn?: string;
  /** Where the alarm mails go. */
  alarmEmail?: string;
  /** Apple's push service, as the owner made it in SNS (decision 0110). */
  pushApplicationArn?: string;
}

/** The parts a deploy adds or takes away by its values. A forgotten value would take a working part away without a word, so leaving one out must be said with "none". */
export function optionalParts(
  stack: Construct,
  config: EnvironmentConfig,
  withServer: boolean,
): OptionalParts {
  const { account, region } = config;
  const part = (
    id: string,
    what: string,
    shape: RegExp,
    example: string,
    asked = true,
  ) => {
    const value = given(stack, id);
    if (value === undefined) {
      if (asked)
        stop(
          stack,
          id,
          `is missing, so this deploy would take away ${what}. Give the same value as in the last deploy, or -c ${id}=${LEFT_OUT} to leave this part out on purpose.`,
        );
      return undefined;
    }
    if (value === LEFT_OUT) return undefined;
    if (!shape.test(value))
      throw new Error(
        `${id} must be ${example}, or the word ${LEFT_OUT} to leave this part out on purpose.`,
      );
    return value;
  };

  return {
    certificateArn: part(
      'apiCertificateArn',
      'our own address, and the app could not reach the server',
      new RegExp(`^arn:aws:acm:${region}:${account}:certificate/[\\w-]+$`),
      `a certificate in ${region} of this account, like arn:aws:acm:${region}:<account>:certificate/<id>`,
      // Without a server there is no gateway to put our address on.
      withServer,
    ),
    alarmEmail: part(
      'alarmEmail',
      'the alarm mails',
      /^[^\s@]+@[^\s@]+$/,
      'one mail address',
    ),
    pushApplicationArn: part(
      'pushApnsApplicationArn',
      "the server's permission to send push",
      new RegExp(
        `^arn:aws:sns:${region}:${account}:app/APNS(_SANDBOX)?/[A-Za-z0-9_.-]{1,256}$`,
      ),
      `an SNS Apple platform application in ${region} of this account, like arn:aws:sns:${region}:<account>:app/APNS/<name>`,
    ),
  };
}
