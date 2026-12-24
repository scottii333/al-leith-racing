import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Stack } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { ENVIRONMENT_NAMES } from '../lib/config/environments.js';
import { buildPlace, templateOf } from './helpers.js';

const alarmsOf = (template: Template) =>
  Object.values(template.findResources('AWS::CloudWatch::Alarm')).map(
    (alarm) => alarm.Properties,
  );

describe.each(ENVIRONMENT_NAMES)('alarms of %s', (place) => {
  const template = templateOf(place, 'api');

  it('has one topic that only secure calls reach, and lets in only this place’s alarms', () => {
    template.hasResourceProperties('AWS::SNS::Topic', {
      TopicName: `alr-${place}-alarms`,
    });
    const policy = JSON.stringify(
      Object.values(template.findResources('AWS::SNS::TopicPolicy'))[0]
        ?.Properties.PolicyDocument,
    );
    expect(policy).toContain('aws:SecureTransport');
    expect(policy).toContain('cloudwatch.amazonaws.com');
    expect(policy).toContain(`alarm:alr-${place}-*`);
    expect(policy).toContain('aws:SourceAccount');
  });

  it('watches the server, the gateway, the database and the member steps', () => {
    const names = alarmsOf(template)
      .map((alarm) => alarm.AlarmName)
      .sort();

    expect(names).toEqual(
      [
        'DatabaseBusy',
        'DatabaseLowDisk',
        'DatabaseLowMemory',
        'CognitoStepFailed',
        'StorageStepFailed',
        'NoServerRunning',
        'ServerCpuHigh',
        'ServerMemoryHigh',
        'GatewayServerErrors',
        'GatewaySlow',
        'CleanUpMissed',
      ]
        .map((name) => `alr-${place}-${name}`)
        .sort(),
    );
  });

  it('sends every alarm to the topic', () => {
    for (const alarm of alarmsOf(template)) {
      expect(alarm.AlarmActions).toHaveLength(1);
    }
  });

  it('treats a server that sends no numbers as down', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: `alr-${place}-NoServerRunning`,
      TreatMissingData: 'breaching',
      ComparisonOperator: 'LessThanThreshold',
      Threshold: 0,
      Period: 60,
      EvaluationPeriods: 5,
      DatapointsToAlarm: 5,
    });
  });

  it('counts the log line the server writes when Cognito failed to remove access', () => {
    template.hasResourceProperties('AWS::Logs::MetricFilter', {
      FilterPattern: '"Cognito did not"',
      MetricTransformations: [
        Match.objectLike({
          MetricName: 'CognitoStepFailed',
          MetricNamespace: 'AlrApi',
        }),
      ],
    });
  });

  it("counts the log line the server writes when a deleted member's files stay in S3", () => {
    template.hasResourceProperties('AWS::Logs::MetricFilter', {
      FilterPattern: '"Storage did not delete"',
      MetricTransformations: [
        Match.objectLike({
          MetricName: 'StorageStepFailed',
          MetricNamespace: 'AlrApi',
        }),
      ],
    });
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: `alr-${place}-StorageStepFailed`,
      Threshold: 1,
    });
  });

  it('warns when the nightly clean-up has not finished for two days, silence included', () => {
    template.hasResourceProperties('AWS::Logs::MetricFilter', {
      FilterPattern: '"Clean-up finished"',
      MetricTransformations: [
        Match.objectLike({ MetricName: 'CleanUpFinished', MetricValue: '1' }),
      ],
    });
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: `alr-${place}-CleanUpMissed`,
      ComparisonOperator: 'LessThanThreshold',
      Threshold: 1,
      Period: 86400,
      EvaluationPeriods: 2,
      TreatMissingData: 'breaching',
    });
  });

  it('watches the exact words the account deletion logs', () => {
    const code = readFileSync(
      fileURLToPath(
        new URL(
          '../../backend/src/profiles/account-deletion.service.ts',
          import.meta.url,
        ),
      ),
      'utf8',
    );
    expect(code).toContain('Storage did not delete');
    expect(code).toContain('Cognito did not delete');
  });

  it('warns about a nearly full disk by the disk the place starts with', () => {
    const start = { development: 20, preview: 20, production: 50 }[place];
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: `alr-${place}-DatabaseLowDisk`,
      Threshold: start * 1024 ** 3 * 0.1,
    });
  });

  it('prints the topic address and has no mail address written in the code', () => {
    expect(Object.keys(template.toJSON().Outputs)).toContain('AlarmTopicArn');
    template.resourceCountIs('AWS::SNS::Subscription', 0);
  });
});

describe('alarms: mail address', () => {
  const build = (context: Record<string, unknown>) =>
    Template.fromStack(
      buildPlace('preview', context).app.node.findChild(
        'alr-preview-api',
      ) as Stack,
    );

  it('subscribes the address given at deploy time', () => {
    build({ alarmEmail: 'alarms@example.com' }).hasResourceProperties(
      'AWS::SNS::Subscription',
      { Protocol: 'email', Endpoint: 'alarms@example.com' },
    );
  });

  it('keeps the database and member-step alarms before the server exists', () => {
    const names = alarmsOf(build({ withServer: 'false' })).map(
      (alarm) => alarm.AlarmName as string,
    );

    expect(names).toContain('alr-preview-DatabaseBusy');
    expect(names.some((name) => name.includes('NoServerRunning'))).toBe(false);
    expect(names.some((name) => name.includes('Gateway'))).toBe(false);
    expect(names).not.toContain('alr-preview-CleanUpMissed');
  });
});
