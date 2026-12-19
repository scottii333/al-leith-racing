import { Validations } from 'aws-cdk-lib';
import { AwsSolutionsChecks } from 'cdk-nag';
import type { IConstruct } from 'constructs';

export const MIN_REASON_LENGTH = 30;

export interface Suppression {
  /** The cdk-nag rule, for example AwsSolutions-S1, or one finding such as AwsSolutions-IAM5[Action::s3:*]. */
  id: string;
  /** Why the rule does not apply here, in plain words. Checked for length so it cannot be left empty. */
  reason: string;
}

// The AWS Solutions rule pack checks every resource when the app is built and fails the build on an error.
export function applySecurityChecks(app: IConstruct): void {
  Validations.of(app).addPlugins(
    new AwsSolutionsChecks(app, { verbose: true }),
  );
}

// The only door for an exception: it must say why, and it is read in the pull request.
export function suppress(scope: IConstruct, suppression: Suppression): void {
  if (suppression.reason.trim().length < MIN_REASON_LENGTH) {
    throw new Error(
      `The reason for suppressing ${suppression.id} must be at least ${MIN_REASON_LENGTH} characters.`,
    );
  }
  Validations.of(scope).acknowledge(suppression);
}
