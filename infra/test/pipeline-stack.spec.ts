import { Match } from 'aws-cdk-lib/assertions';
import { deployNames, GITHUB } from '../lib/config/deploy-names.js';
import { templateOf } from './helpers.js';

const PLACES = ['development', 'preview', 'production'] as const;
const template = (place: string) => templateOf(place, 'pipeline');

const roleOf = (place: string) =>
  Object.values(template(place).findResources('AWS::IAM::Role'))[0]!;

const statementsOf = (place: string) =>
  roleOf(place).Properties.Policies[0].PolicyDocument.Statement as {
    Sid: string;
    Action: string | string[];
    Resource: unknown;
    Condition?: unknown;
  }[];

const asList = (value: string | string[]) =>
  Array.isArray(value) ? value : [value];

describe('pipeline stack: how GitHub Actions gets into AWS', () => {
  it.each(PLACES)('makes the GitHub sign-in provider in %s', (place) => {
    template(place).hasResourceProperties('AWS::IAM::OIDCProvider', {
      Url: 'https://token.actions.githubusercontent.com',
      ClientIdList: ['sts.amazonaws.com'],
    });
  });

  it.each(PLACES)(
    "trusts only this repository, this workflow on main and the place's own GitHub Environment in %s",
    (place) => {
      const trust = roleOf(place).Properties.AssumeRolePolicyDocument
        .Statement as {
        Effect: string;
        Action: string;
        Principal: unknown;
        Condition: { StringEquals: Record<string, string> };
      }[];

      expect(trust).toHaveLength(1);
      expect(trust[0]!.Effect).toBe('Allow');
      expect(trust[0]!.Action).toBe('sts:AssumeRoleWithWebIdentity');
      expect(trust[0]!.Condition).toEqual({
        StringEquals: {
          'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
          'token.actions.githubusercontent.com:sub': `repo:scottii333@145848529/al-leith-racing@1402966785:environment:${place}`,
          'token.actions.githubusercontent.com:repository_id':
            GITHUB.repositoryId,
          'token.actions.githubusercontent.com:job_workflow_ref':
            'scottii333/al-leith-racing/.github/workflows/deploy-backend.yml@refs/heads/main',
        },
      });
    },
  );

  it.each(PLACES)(
    'never trusts a wildcard or a person: the only principal is the GitHub provider in %s',
    (place) => {
      const text = JSON.stringify(
        roleOf(place).Properties.AssumeRolePolicyDocument,
      );

      expect(text).not.toMatch(/"AWS"/);
      expect(text).not.toContain('"*"');
      expect(text).not.toContain('*');
      expect(text).toContain('"Federated"');
    },
  );

  it.each(PLACES)('limits a session to one hour in %s', (place) => {
    template(place).hasResourceProperties('AWS::IAM::Role', {
      RoleName: `alr-${place}-github-deploy`,
      MaxSessionDuration: 3600,
    });
  });

  it('gives the role no way to change AWS itself: no CloudFormation, no admin, no secrets', () => {
    for (const place of PLACES) {
      const actions = statementsOf(place).flatMap((s) => asList(s.Action));
      const text = JSON.stringify(roleOf(place).Properties.Policies);

      expect(roleOf(place).Properties.ManagedPolicyArns).toBeUndefined();
      expect(actions.filter((a) => a.startsWith('cloudformation:'))).toEqual(
        [],
      );
      expect(actions.filter((a) => a.startsWith('secretsmanager:'))).toEqual(
        [],
      );
      expect(actions.filter((a) => a.startsWith('ssm:'))).toEqual([]);
      expect(actions.filter((a) => a.includes('*'))).toEqual([]);
      expect(actions.filter((a) => a.startsWith('iam:'))).toEqual([
        'iam:PassRole',
      ]);
      expect(text).not.toContain('"Action":"*"');
    }
  });

  it('allows only the calls the deploy needs, on the names of its own place', () => {
    const { repository, cluster, service, migrateFamily } = deployNames({
      name: 'preview',
    });
    const byId = Object.fromEntries(
      statementsOf('preview').map((s) => [s.Sid, s]),
    );

    expect(Object.keys(byId).sort()).toEqual([
      'EcrLogin',
      'EcrPushToOurRepositoryOnly',
      'HandServerRolesToEcsOnly',
      'MigrateTaskOfThisPlaceOnly',
      'ServiceOfThisPlaceOnly',
      'TaskDefinitionReadAndNewCopy',
      'WatchTasksOfThisPlace',
    ]);
    expect(JSON.stringify(byId.EcrPushToOurRepositoryOnly!.Resource)).toContain(
      `repository/${repository}`,
    );
    expect(byId.EcrPushToOurRepositoryOnly!.Action).toContain(
      'ecr:BatchGetImage',
    );
    expect(JSON.stringify(byId.ServiceOfThisPlaceOnly!.Resource)).toContain(
      `service/${cluster}/${service}`,
    );
    expect(JSON.stringify(byId.MigrateTaskOfThisPlaceOnly!.Resource)).toContain(
      `task-definition/${migrateFamily}:*`,
    );
    expect(
      JSON.stringify(byId.MigrateTaskOfThisPlaceOnly!.Resource),
    ).not.toContain('alr-preview-api:');
    expect(byId.HandServerRolesToEcsOnly!.Condition).toEqual({
      StringEquals: { 'iam:PassedToService': 'ecs-tasks.amazonaws.com' },
    });
  });

  it('takes a database snapshot before a migration only where the data is real', () => {
    const sids = (place: string) => statementsOf(place).map((s) => s.Sid);

    expect(sids('production')).toEqual(
      expect.arrayContaining([
        'SnapshotBeforeMigration',
        'WatchSnapshots',
        'DeleteOldSnapshots',
      ]),
    );
    for (const place of ['preview', 'development']) {
      expect(sids(place)).not.toContain('SnapshotBeforeMigration');
      expect(sids(place)).not.toContain('DeleteOldSnapshots');
    }
  });

  it('may delete only the copies it makes, never another copy or the database', () => {
    const deleting = (place: string) =>
      statementsOf(place).filter((s) =>
        asList(s.Action).some((action) => action.startsWith('rds:Delete')),
      );

    expect(deleting('production')).toEqual([
      {
        Sid: 'DeleteOldSnapshots',
        Effect: 'Allow',
        Action: 'rds:DeleteDBSnapshot',
        Resource:
          'arn:aws:rds:eu-north-1:123456789012:snapshot:alr-production-predeploy-*',
      },
    ]);
    expect(deleting('preview')).toEqual([]);
    expect(deleting('development')).toEqual([]);
  });

  it('may list the copies of its own database, and of no other', () => {
    const listing = statementsOf('production').filter((s) =>
      asList(s.Action).includes('rds:DescribeDBSnapshots'),
    );

    expect(listing.map((s) => s.Resource)).toEqual([
      [
        'arn:aws:rds:eu-north-1:123456789012:db:alr-production-database',
        'arn:aws:rds:eu-north-1:123456789012:snapshot:alr-production-predeploy-*',
      ],
    ]);
  });

  it('may tag only the copies it makes, never the database or another copy', () => {
    const tagging = (place: string) =>
      statementsOf(place).filter((s) =>
        asList(s.Action).includes('rds:AddTagsToResource'),
      );

    expect(tagging('production')).toEqual([
      expect.objectContaining({
        Action: 'rds:AddTagsToResource',
        Resource:
          'arn:aws:rds:eu-north-1:123456789012:snapshot:alr-production-predeploy-*',
      }),
    ]);
    expect(tagging('preview')).toEqual([]);
    expect(tagging('development')).toEqual([]);
  });

  it('keeps each place on its own names, so preview can never reach production', () => {
    for (const place of ['preview', 'production'] as const) {
      const other = place === 'preview' ? 'production' : 'preview';
      const text = JSON.stringify(roleOf(place).Properties);

      expect(text).toContain(`alr-${place}-`);
      expect(text).not.toContain(`alr-${other}-`);
      expect(text).not.toContain(`environment:${other}`);
    }
  });

  it('prints the role address so the owner can copy it into GitHub', () => {
    template('preview').hasOutput('DeployRoleArn', Match.anyValue());
  });
});
