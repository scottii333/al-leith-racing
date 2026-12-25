import { Annotations } from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import { deployNames } from './deploy-names.js';
import type { EnvironmentConfig } from './load-config.js';

export const FIRST_IMAGE_TAG = 'bootstrap';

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
