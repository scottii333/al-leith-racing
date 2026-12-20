import type { Stack } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { ENVIRONMENT_NAMES } from '../lib/config/environments.js';
import { buildPlace, templateOf } from './helpers.js';

const TASKS = {
  development: { min: 1, max: 2 },
  preview: { min: 1, max: 2 },
  production: { min: 2, max: 4 },
};

type Statement = {
  Action: string | string[];
  Effect: string;
  Resource: unknown;
};

// Every statement of every policy attached to the role that starts with the given name.
function statementsOf(template: Template, roleName: string): Statement[] {
  return Object.values(template.findResources('AWS::IAM::Policy')).flatMap(
    (policy) => {
      const roles = JSON.stringify(policy.Properties.Roles);
      return roles.includes(roleName)
        ? (policy.Properties.PolicyDocument.Statement as Statement[])
        : [];
    },
  );
}

const asList = (value: string | string[]) =>
  Array.isArray(value) ? value : [value];

describe.each(ENVIRONMENT_NAMES)('api stack of %s', (place) => {
  const template = templateOf(place, 'api');
  const production = place === 'production';

  const taskDefinition = (family: string) =>
    Object.values(
      template.findResources('AWS::ECS::TaskDefinition', {
        Properties: { Family: `alr-${place}-${family}` },
      }),
    )[0]!.Properties;

  it('runs the server on Fargate ARM, a quarter of a core and 512 MB', () => {
    expect(taskDefinition('api')).toMatchObject({
      Cpu: '256',
      Memory: '512',
      NetworkMode: 'awsvpc',
      RequiresCompatibilities: ['FARGATE'],
      RuntimePlatform: {
        CpuArchitecture: 'ARM64',
        OperatingSystemFamily: 'LINUX',
      },
    });
  });

  it('puts no secret in plain settings: they come from Secrets Manager', () => {
    const [container] = taskDefinition('api').ContainerDefinitions;
    const names: string[] = container.Environment.map(
      (item: { Name: string }) => item.Name,
    );

    expect(names).toEqual(
      expect.arrayContaining([
        'NODE_ENV',
        'DATABASE_SSL',
        'TRUSTED_PROXIES',
        'COGNITO_USER_POOL_ID',
        'COGNITO_CLIENT_ID',
        'MEDIA_BUCKET',
      ]),
    );
    expect(names.filter((name) => /SECRET|PASSWORD|URL$/.test(name))).toEqual(
      [],
    );
    expect(JSON.stringify(container.Environment)).not.toContain('resolve:');
    expect(
      container.Secrets.map((item: { Name: string }) => item.Name).sort(),
    ).toEqual(['DATABASE_URL', 'ORIGIN_SECRET']);
    expect(container.Environment).toEqual(
      expect.arrayContaining([
        { Name: 'NODE_ENV', Value: 'production' },
        { Name: 'DATABASE_SSL', Value: 'true' },
        { Name: 'TRUSTED_PROXIES', Value: '1' },
      ]),
    );
  });

  it('checks its own health inside the container, as the image does', () => {
    const [container] = taskDefinition('api').ContainerDefinitions;

    expect(container.HealthCheck.Command.join(' ')).toContain(
      '127.0.0.1:3000/health',
    );
    expect(container.PortMappings).toEqual([
      { ContainerPort: 3000, Protocol: 'tcp' },
    ]);
  });

  it('builds the database address from the generated password, never written out', () => {
    const secret = Object.values(
      template.findResources('AWS::SecretsManager::Secret', {
        Properties: { Name: `alr/${place}/api/database-url` },
      }),
    )[0]!;
    const text = JSON.stringify(secret.Properties.SecretString);

    expect(text).toContain('postgres://{{resolve:secretsmanager:');
    expect(text).toContain(':SecretString:password::}}');
    expect(secret.DeletionPolicy).toBe(production ? 'Retain' : 'Delete');
  });

  it('makes the origin secret itself, 48 letters and digits', () => {
    template.hasResourceProperties('AWS::SecretsManager::Secret', {
      Name: `alr/${place}/api/origin-secret`,
      GenerateSecretString: { PasswordLength: 48, ExcludePunctuation: true },
    });
  });

  it('lets the server touch only three media folders and four Cognito steps', () => {
    const statements = statementsOf(template, 'ServerTaskTaskRole');
    const resources = statements.flatMap((statement) =>
      JSON.stringify(statement.Resource),
    );

    for (const statement of statements) {
      expect(statement.Effect).toBe('Allow');
      for (const action of asList(statement.Action)) {
        expect(action).not.toContain('*');
      }
    }
    expect(resources.join()).not.toContain('"*"');
    const objectArns = statements
      .filter((s) => asList(s.Action).includes('s3:PutObject'))
      .flatMap((s) => s.Resource as string[]);
    expect(objectArns.sort()).toEqual(
      ['horses', 'profiles', 'updates'].map(
        (folder) => `arn:aws:s3:::alr-${place}-media-123456789012/${folder}/*`,
      ),
    );
    const cognito = statements.find((s) =>
      asList(s.Action).some((a) => a.startsWith('cognito-idp:')),
    )!;
    expect(asList(cognito.Action).sort()).toEqual([
      'cognito-idp:AdminCreateUser',
      'cognito-idp:AdminDeleteUser',
      'cognito-idp:AdminDisableUser',
      'cognito-idp:AdminUserGlobalSignOut',
    ]);
    expect(Array.isArray(cognito.Resource)).toBe(false);
  });

  it('gives the task role no database, key or secret permission', () => {
    const text = JSON.stringify(statementsOf(template, 'ServerTaskTaskRole'));

    expect(text).not.toMatch(/secretsmanager|kms:|rds|ssm:/);
  });

  it('lets the start-up role read only its own two secrets and pull its own image', () => {
    const statements = statementsOf(template, 'ServerTaskExecutionRole');
    const open = statements.filter(
      (statement) => JSON.stringify(statement.Resource) === '"*"',
    );

    expect(open.map((statement) => statement.Action)).toEqual([
      'ecr:GetAuthorizationToken',
    ]);
    const secretReads = statements.find((s) =>
      asList(s.Action).includes('secretsmanager:GetSecretValue'),
    )!;
    expect(secretReads.Resource).toHaveLength(2);
  });

  it('keeps images with unchangeable tags and scans every push', () => {
    template.hasResourceProperties('AWS::ECR::Repository', {
      RepositoryName: `alr-${place}-api`,
      ImageTagMutability: 'IMMUTABLE',
      ImageScanningConfiguration: { ScanOnPush: true },
      EncryptionConfiguration: Match.absent(),
    });
  });

  it('runs in the public rooms with the server door and a public address, behind no inbound rule here', () => {
    template.hasResourceProperties('AWS::ECS::Service', {
      LaunchType: 'FARGATE',
      EnableExecuteCommand: false,
      NetworkConfiguration: {
        AwsvpcConfiguration: { AssignPublicIp: 'ENABLED' },
      },
      DeploymentConfiguration: Match.objectLike({
        DeploymentCircuitBreaker: { Enable: true, Rollback: true },
      }),
    });
    expect(
      Object.keys(template.findResources('AWS::EC2::SecurityGroup')),
    ).toHaveLength(0);
    for (const ingress of Object.values(
      template.findResources('AWS::EC2::SecurityGroupIngress'),
    )) {
      expect(ingress.Properties.CidrIp).toBeUndefined();
    }
  });

  it('adds copies when busy, between the fewest and the most of the place', () => {
    template.hasResourceProperties(
      'AWS::ApplicationAutoScaling::ScalableTarget',
      {
        MinCapacity: TASKS[place].min,
        MaxCapacity: TASKS[place].max,
      },
    );
    template.hasResourceProperties(
      'AWS::ApplicationAutoScaling::ScalingPolicy',
      {
        TargetTrackingScalingPolicyConfiguration: Match.objectLike({
          TargetValue: 60,
        }),
      },
    );
  });

  it('is found by API Gateway through a private name, by address and port', () => {
    template.hasResourceProperties('AWS::ServiceDiscovery::Service', {
      DnsConfig: Match.objectLike({
        DnsRecords: [{ Type: 'SRV', TTL: 10 }],
      }),
    });
    template.resourceCountIs('AWS::ServiceDiscovery::PrivateDnsNamespace', 1);
  });

  it('has a one-off task for database changes with no permission of its own', () => {
    const [container] = taskDefinition('api-oneoff').ContainerDefinitions;

    expect(container.Command).toEqual([
      'node',
      'dist/database/migrate.command.js',
    ]);
    expect(
      container.Secrets.map((item: { Name: string }) => item.Name),
    ).toEqual(['DATABASE_URL']);
    expect(statementsOf(template, 'OneOffTaskTaskRole')).toEqual([]);
  });

  it('keeps the logs as long as the place says, and in production after deletion', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: `/alr/${place}/api`,
      RetentionInDays: { development: 14, preview: 30, production: 90 }[place],
    });
    const group = Object.values(
      template.findResources('AWS::Logs::LogGroup'),
    )[0]!;
    expect(group.DeletionPolicy).toBe(production ? 'Retain' : 'Delete');
  });

  it('prints what the owner needs to push an image and run a task', () => {
    expect(Object.keys(template.toJSON().Outputs).sort()).toEqual([
      'ClusterName',
      'OneOffTaskDefinition',
      'PublicSubnetIds',
      'RepositoryUri',
      'ServerSecurityGroupId',
      'ServiceName',
    ]);
  });
});

describe('api stack: first deploy with no server yet', () => {
  const stack = buildPlace('preview', { serverTasks: 0 }).app.node.findChild(
    'alr-preview-api',
  ) as Stack;
  const template = Template.fromStack(stack);

  it('creates the repository and the service with zero copies and no scaling', () => {
    template.resourceCountIs('AWS::ECR::Repository', 1);
    template.hasResourceProperties('AWS::ECS::Service', { DesiredCount: 0 });
    template.resourceCountIs('AWS::ApplicationAutoScaling::ScalableTarget', 0);
  });
});

describe('api stack: the image tag', () => {
  it('comes from the deploy command', () => {
    const stack = buildPlace('preview', {
      imageTag: 'abc123',
    }).app.node.findChild('alr-preview-api') as Stack;

    expect(JSON.stringify(Template.fromStack(stack).toJSON())).toContain(
      ':abc123',
    );
  });
});
