import { App, Stack } from 'aws-cdk-lib';
import { Bucket } from 'aws-cdk-lib/aws-s3';
import {
  applySecurityChecks,
  suppress,
} from '../lib/aspects/security-checks.js';

function appWithBucket() {
  const app = new App({
    context: { '@aws-cdk/core:validateAgainstDefaultRules': true },
  });
  const stack = new Stack(app, 'Test');
  const bucket = new Bucket(stack, 'Bucket', { enforceSSL: true });
  applySecurityChecks(app);
  return { app, bucket };
}

describe('security checks', () => {
  it('fail the build when a rule of the AWS Solutions pack is broken', () => {
    const { app } = appWithBucket();

    expect(() => app.synth()).toThrow(/AwsSolutions-S1/);
  });

  it('let an exception through only when it has a real reason', () => {
    const { app, bucket } = appWithBucket();

    suppress(bucket, {
      id: 'AwsSolutions-S1',
      reason: 'Test bucket that holds nothing and is deleted with the stack.',
    });

    expect(() => app.synth()).not.toThrow();
  });

  it.each(['', '   ', 'not needed'])('refuses a short reason %j', (reason) => {
    const { bucket } = appWithBucket();

    expect(() => suppress(bucket, { id: 'AwsSolutions-S1', reason })).toThrow(
      /at least 30 characters/,
    );
  });
});
