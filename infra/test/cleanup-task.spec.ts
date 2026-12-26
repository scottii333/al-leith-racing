import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Stack } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import {
  ENVIRONMENT_NAMES,
  ENVIRONMENT_SETTINGS,
} from '../lib/config/environments.js';
import { ACCOUNT_FOLDERS } from '../lib/stacks/api-stack.js';
import { buildPlace, templateOf } from './helpers.js';

const pushOf = (place: string) =>
  `arn:aws:sns:eu-north-1:123456789012:app/APNS/alr-${place}-ios`;

const templateFor = (
  place: string,
  options: { deletes?: boolean; context?: Record<string, unknown> } = {},
) =>
  Template.fromStack(
    buildPlace(
      place,
      options.context,
      options.deletes === undefined ? {} : { cleanUpDeletes: options.deletes },
    ).app.node.findChild(`alr-${place}-api`) as Stack,
  );

type Statement = { Action: string | string[]; Resource: unknown };

// What one of the clean-up's roles may do; "TaskRole", "ExecutionRole" or "ScheduleRole".
const allowed = (template: Template, role: string) =>
  Object.entries(template.findResources('AWS::IAM::Policy'))
    .filter(([id]) => id.startsWith(`CleanUp${role}`))
    .flatMap(
      ([, policy]) => policy.Properties.PolicyDocument.Statement as Statement[],
    );
const actionsOf = (statements: Statement[]) =>
  statements.flatMap(({ Action }) => Action).sort();

const backendFile = (path: string) =>
  fileURLToPath(new URL(`../../backend/${path}`, import.meta.url));

describe.each(ENVIRONMENT_NAMES)('nightly clean-up of %s', (place) => {
  // Built with push set up, as a real place is, so no permission is missing just because push is.
  const template = templateFor(place, {
    context: { pushApnsApplicationArn: pushOf(place) },
  });
  const schedule = Object.values(
    template.findResources('AWS::Scheduler::Schedule'),
  )[0]!.Properties;
  const definition = Object.values(
    template.findResources('AWS::ECS::TaskDefinition', {
      Properties: { Family: `alr-${place}-cleanup` },
    }),
  )[0]!.Properties;

  it('runs once a night, after the backup and before the UTC day ends', () => {
    template.resourceCountIs('AWS::Scheduler::Schedule', 1);
    expect(schedule).toMatchObject({
      Name: `alr-${place}-cleanup`,
      ScheduleExpression: 'cron(40 23 * * ? *)',
      ScheduleExpressionTimezone: 'UTC',
      FlexibleTimeWindow: { Mode: 'OFF' },
    });
    expect(schedule.Target.EcsParameters).toMatchObject({
      LaunchType: 'FARGATE',
      TaskCount: 1,
    });
  });

  it('starts the newest copy of the definition, so it follows every deploy', () => {
    expect(schedule.Target.EcsParameters.TaskDefinitionArn).toBe(
      `arn:aws:ecs:eu-north-1:123456789012:task-definition/alr-${place}-cleanup`,
    );
  });

  it('deletes for real in production only; everywhere else it only reports', () => {
    const deletes = place === 'production';
    expect(JSON.parse(schedule.Target.Input as string)).toEqual({
      containerOverrides: [
        {
          name: 'cleanup',
          environment: [{ name: 'CLEAN_UP_DELETES', value: String(deletes) }],
        },
      ],
    });
    // The second lock: where the switch is off, the role itself cannot delete.
    expect(actionsOf(allowed(template, 'TaskRole'))).toEqual(
      deletes
        ? ['s3:DeleteObject', 's3:ListBucket', 'sns:DeleteEndpoint']
        : ['s3:ListBucket'],
    );
  });

  it('is the smallest task, with one container that runs the clean-up command', () => {
    expect(definition).toMatchObject({ Cpu: '256', Memory: '512' });
    expect(definition.ContainerDefinitions).toHaveLength(1);
    const [container] = definition.ContainerDefinitions;
    expect(container.Name).toBe('cleanup');
    expect(container.Command).toEqual([
      'node',
      'dist/cleanup/cleanup.command.js',
    ]);
    expect(container.PortMappings).toBeUndefined();
  });

  it('gets only the server user of the database and one secret', () => {
    const [container] = definition.ContainerDefinitions;
    const settings = JSON.stringify(container.Environment);

    expect(settings).toContain('postgres://alr_app@');
    expect(settings).not.toMatch(/alr_owner|alr_admin|COGNITO|resolve:/);
    expect(container.Secrets.map((s: { Name: string }) => s.Name)).toEqual([
      'DATABASE_PASSWORD',
    ]);
    const secrets = allowed(template, 'ExecutionRole').filter((s) =>
      actionsOf([s]).includes('secretsmanager:GetSecretValue'),
    );
    expect(secrets).toHaveLength(1);
    expect(JSON.stringify(secrets[0]!.Resource)).toContain('ServerPassword');
    expect(JSON.stringify(secrets[0]!.Resource)).not.toContain('Owner');
  });

  it('may look at the names in the four folders and open no file', () => {
    expect(allowed(template, 'TaskRole')[0]).toMatchObject({
      Condition: {
        StringLike: {
          's3:prefix': ['updates/*', 'horses/*', 'profiles/*', 'content/*'],
        },
      },
    });
  });

  it('lets the schedule start this task only, in this cluster only, and hand over only its two roles', () => {
    const statements = allowed(template, 'ScheduleRole');
    expect(actionsOf(statements)).toEqual(['ecs:RunTask', 'iam:PassRole']);
    const [run, pass] = ['ecs:RunTask', 'iam:PassRole'].map((action) =>
      statements.find((s) => actionsOf([s]).includes(action))!,
    );
    const family = `arn:aws:ecs:eu-north-1:123456789012:task-definition/alr-${place}-cleanup`;
    expect(run!.Resource).toEqual([family, `${family}:*`]);
    expect(run).toMatchObject({
      Condition: { ArnEquals: { 'ecs:cluster': expect.anything() } },
    });
    expect(pass!.Resource).toHaveLength(2);
    expect(JSON.stringify(pass!.Resource)).not.toMatch(/Migrate|\*/);
    expect(pass).toMatchObject({
      Condition: {
        StringEquals: { 'iam:PassedToService': 'ecs-tasks.amazonaws.com' },
      },
    });
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: `alr-${place}-cleanup-schedule`,
      AssumeRolePolicyDocument: Match.objectLike({
        Statement: [
          Match.objectLike({
            Principal: { Service: 'scheduler.amazonaws.com' },
            Condition: {
              StringEquals: {
                'aws:SourceAccount': '123456789012',
                'aws:SourceArn':
                  'arn:aws:scheduler:eu-north-1:123456789012:schedule-group/default',
              },
            },
          }),
        ],
      }),
    });
  });

  it('keeps its log as long as the place says, and in production after deletion', () => {
    template.hasResource('AWS::Logs::LogGroup', {
      Properties: {
        LogGroupName: `/alr/${place}/cleanup`,
        RetentionInDays: { development: 14, preview: 30, production: 90 }[
          place
        ],
      },
      DeletionPolicy: place === 'production' ? 'Retain' : 'Delete',
    });
  });
});

describe('nightly clean-up of production, which really deletes', () => {
  // No override here: the real setting of the place is what is tested.
  const template = templateFor('production', {
    context: { pushApnsApplicationArn: pushOf('production') },
  });
  const statements = allowed(template, 'TaskRole');
  const resourcesFor = (action: string) =>
    statements
      .filter((s) => actionsOf([s]).includes(action))
      .flatMap((s) => s.Resource);

  it('may delete the members files and nothing of the public pages', () => {
    expect(resourcesFor('s3:DeleteObject').sort()).toEqual(
      ACCOUNT_FOLDERS.map(
        (folder) =>
          `arn:aws:s3:::alr-production-media-123456789012/${folder}/*`,
      ).sort(),
    );
  });

  it('may forget phones of our own push application only', () => {
    expect(resourcesFor('sns:DeleteEndpoint')).toEqual([
      pushOf('production'),
      'arn:aws:sns:eu-north-1:123456789012:endpoint/APNS/alr-production-ios/*',
    ]);
  });

  it('gets no push permission while push is not set up', () => {
    const quiet = templateFor('production');
    expect(actionsOf(allowed(quiet, 'TaskRole'))).toEqual([
      's3:DeleteObject',
      's3:ListBucket',
    ]);
  });

  it('starts from the same definition, so switching needs no new deploy of the server', () => {
    const definitionOf = (deletes: boolean) =>
      Object.values(
        templateFor('production', { deletes }).findResources(
          'AWS::ECS::TaskDefinition',
          { Properties: { Family: 'alr-production-cleanup' } },
        ),
      )[0]!.Properties;
    expect(definitionOf(true)).toEqual(definitionOf(false));
  });
});

// A file deleted by mistake can be taken back only where storage keeps a hidden copy of it.
describe.each(
  ENVIRONMENT_NAMES.filter(
    (place) => ENVIRONMENT_SETTINGS[place].cleanUpDeletes,
  ),
)('nightly clean-up of %s, where it may delete', (place) => {
  it('has storage that keeps a hidden copy of a deleted file', () => {
    templateOf(place, 'media').hasResourceProperties('AWS::S3::Bucket', {
      BucketName: `alr-${place}-media-123456789012`,
      VersioningConfiguration: { Status: 'Enabled' },
    });
  });
});

describe('nightly clean-up and the server code', () => {
  const rules = readFileSync(
    backendFile('src/cleanup/cleanup.rules.ts'),
    'utf8',
  );

  it('starts a command that exists', () => {
    expect(existsSync(backendFile('src/cleanup/cleanup.command.ts'))).toBe(
      true,
    );
  });

  it('may delete from exactly the folders the code deletes from', () => {
    const folders = /MEMBER_FOLDERS = \[([^\]]*)\]/.exec(rules)?.[1] ?? '';
    expect([...folders.matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([
      ...ACCOUNT_FOLDERS,
    ]);
    expect(rules).toContain("PUBLIC_FOLDER = 'content'");
  });

  it('writes the exact words the alarm looks for', () => {
    expect(rules).toContain("'Clean-up finished.'");
    expect(rules).toContain("'Clean-up finished (report only");
  });

  it('reads the switch by the name the schedule gives', () => {
    expect(
      readFileSync(backendFile('src/config/cleanup-env.ts'), 'utf8'),
    ).toContain('CLEAN_UP_DELETES: z.stringbool().default(false)');
  });
});
