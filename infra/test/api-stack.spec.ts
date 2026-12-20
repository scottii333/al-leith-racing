import type { Stack } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { deployNames } from '../lib/config/deploy-names.js';
import { ENVIRONMENT_NAMES } from '../lib/config/environments.js';
import {
  ACCOUNT_FOLDERS,
  PUBLIC_CONTENT_FOLDERS,
} from '../lib/stacks/api-stack.js';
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

  it('runs the server on Fargate x86, a quarter of a core and 512 MB', () => {
    expect(taskDefinition('api')).toMatchObject({
      Cpu: '256',
      Memory: '512',
      NetworkMode: 'awsvpc',
      RequiresCompatibilities: ['FARGATE'],
      RuntimePlatform: {
        CpuArchitecture: 'X86_64',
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
        'APP_ENV',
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
        { Name: 'APP_ENV', Value: place },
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

  it('lets the server touch only six media folders (delete in three) and four Cognito steps', () => {
    const statements = statementsOf(template, 'TaskRole');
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
    const arn = (folder: string) =>
      `arn:aws:s3:::alr-${place}-media-123456789012/${folder}/*`;
    const arnsFor = (action: string) =>
      statements
        .filter((s) => asList(s.Action).includes(action))
        .flatMap((s) => s.Resource as string[])
        .sort();
    expect(arnsFor('s3:PutObject')).toEqual(
      [...ACCOUNT_FOLDERS, ...PUBLIC_CONTENT_FOLDERS].map(arn).sort(),
    );
    expect(arnsFor('s3:GetObject')).toEqual(arnsFor('s3:PutObject'));
    expect(arnsFor('s3:DeleteObject')).toEqual(
      ['horses', 'profiles', 'updates'].map(arn),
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
    const text = JSON.stringify(statementsOf(template, 'TaskRole'));

    expect(text).not.toMatch(/secretsmanager|kms:|rds|ssm:/);
  });

  it('lets the start-up role read only its own two secrets and pull its own image', () => {
    const statements = statementsOf(template, 'ExecutionRole');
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

  it('runs in the public rooms with the server door and a public address, and no rule lets the internet in', () => {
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

  it('uses the names the deploy role is allowed to touch', () => {
    const names = deployNames({ name: place });

    template.hasResourceProperties('AWS::ECR::Repository', {
      RepositoryName: names.repository,
    });
    template.hasResourceProperties('AWS::ECS::Cluster', {
      ClusterName: names.cluster,
    });
    template.hasResourceProperties('AWS::ECS::Service', {
      ServiceName: names.service,
    });
    expect(taskDefinition('api').Family).toBe(names.taskFamily);
    const roleNames = Object.values(template.findResources('AWS::IAM::Role'))
      .map((role) => role.Properties.RoleName)
      .sort();
    expect(roleNames).toEqual([
      `${names.taskRolePrefix}execution`,
      `${names.taskRolePrefix}task`,
    ]);
  });

  it('has the server as the first and only container, so the deploy can swap its image and run the migration on it', () => {
    const containers = taskDefinition('api').ContainerDefinitions;

    expect(containers).toHaveLength(1);
    expect(containers[0].Name).toBe('api');
    template.resourceCountIs('AWS::ECS::TaskDefinition', 1);
  });

  it('holds only the first image, the deploy workflow puts every other one in', () => {
    const image = JSON.stringify(
      taskDefinition('api').ContainerDefinitions[0].Image,
    );

    expect(image).toContain(':bootstrap');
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
    // CDK ends the name of an output inside a construct with eight letters or digits.
    const printed = Object.keys(template.toJSON().Outputs).map((key) =>
      key.replace(/[0-9A-F]{8}$/, ''),
    );

    expect(printed.sort()).toEqual([
      'AlarmTopicArn',
      'ApiUrl',
      'ClusterName',
      'PublicSubnetIds',
      'RepositoryUri',
      'ServerSecurityGroupId',
      'ServiceName',
      'TaskDefinitionFamily',
    ]);
  });
});

describe('api stack: first deploy with no server yet', () => {
  const stack = buildPlace('preview', {
    withServer: 'false',
  }).app.node.findChild('alr-preview-api') as Stack;
  const template = Template.fromStack(stack);

  it('makes the image store, the task definition and the secrets, but no service, no copies, no scaling', () => {
    template.resourceCountIs('AWS::ECR::Repository', 1);
    template.resourceCountIs('AWS::ECS::TaskDefinition', 1);
    template.resourceCountIs('AWS::SecretsManager::Secret', 2);
    template.resourceCountIs('AWS::ECS::Service', 0);
    template.resourceCountIs('AWS::ApplicationAutoScaling::ScalableTarget', 0);
  });
});
