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
  production: { min: 1, max: 2 },
};

type Statement = {
  Action: string | string[];
  Effect: string;
  Resource: unknown;
};

// Every statement of every policy attached to the role whose id starts with the given name (so ExecutionRole is not MigrateExecutionRole).
function statementsOf(template: Template, roleName: string): Statement[] {
  return Object.values(template.findResources('AWS::IAM::Policy')).flatMap(
    (policy) => {
      const roles = JSON.stringify(policy.Properties.Roles);
      return roles.includes(`"${roleName}`)
        ? (policy.Properties.PolicyDocument.Statement as Statement[])
        : [];
    },
  );
}

const asList = (value: string | string[]) =>
  Array.isArray(value) ? value : [value];

// The plain settings of the server's container (not the secrets).
function taskEnvironment(
  template: Template,
): { Name: string; Value: unknown }[] {
  const task = Object.values(
    template.findResources('AWS::ECS::TaskDefinition', {
      Properties: { Family: Match.stringLikeRegexp('-api$') },
    }),
  )[0]!;
  return task.Properties.ContainerDefinitions[0].Environment;
}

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
    expect(names.filter((name) => /SECRET|PASSWORD/.test(name))).toEqual([]);
    expect(JSON.stringify(container.Environment)).not.toContain('resolve:');
    expect(
      container.Secrets.map((item: { Name: string }) => item.Name).sort(),
    ).toEqual(['DATABASE_PASSWORD', 'OPENAI_API_KEY', 'ORIGIN_SECRET']);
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

  it('gives the server the address of its own database user with no password in it', () => {
    const [container] = taskDefinition('api').ContainerDefinitions;
    const url = JSON.stringify(
      container.Environment.find(
        (item: { Name: string }) => item.Name === 'DATABASE_URL',
      ).Value,
    );

    expect(url).toContain('postgres://alr_app@');
    expect(url).not.toMatch(/alr_app:|alr_owner|alr_admin|resolve:/);
    template.resourceCountIs('AWS::SecretsManager::Secret', 4);
    expect(
      Object.values(
        template.findResources('AWS::SecretsManager::Secret', {
          Properties: { Name: `alr/${place}/api/database-url` },
        }),
      ),
    ).toEqual([]);
  });

  it('makes the two database passwords itself, under the database key and never the default one', () => {
    for (const user of ['owner', 'server']) {
      const secret = Object.values(
        template.findResources('AWS::SecretsManager::Secret', {
          Properties: { Name: `alr/${place}/database/${user}` },
        }),
      )[0]!;

      expect(secret.Properties.GenerateSecretString).toMatchObject({
        PasswordLength: 32,
        ExcludePunctuation: true,
      });
      expect(JSON.stringify(secret.Properties.KmsKeyId)).toContain(
        'DatabaseKey',
      );
      expect(secret.DeletionPolicy).toBe(production ? 'Retain' : 'Delete');
    }
    const originSecret = Object.values(
      template.findResources('AWS::SecretsManager::Secret', {
        Properties: { Name: `alr/${place}/api/origin-secret` },
      }),
    )[0]!;
    expect(originSecret.Properties.KmsKeyId).toBeUndefined();
  });

  it('has a separate migrate task that alone holds the owner and master passwords', () => {
    const [container] = taskDefinition('migrate').ContainerDefinitions;
    const environment = Object.fromEntries(
      container.Environment.map((item: { Name: string; Value: unknown }) => [
        item.Name,
        JSON.stringify(item.Value),
      ]),
    );

    expect(container.Name).toBe('migrate');
    expect(container.Command).toEqual([
      'node',
      'dist/database/migrate.command.js',
    ]);
    expect(
      container.Secrets.map((item: { Name: string }) => item.Name).sort(),
    ).toEqual([
      'DATABASE_ADMIN_PASSWORD',
      'DATABASE_APP_PASSWORD',
      'DATABASE_PASSWORD',
    ]);
    expect(environment.DATABASE_URL).toContain('postgres://alr_owner@');
    expect(environment.DATABASE_ADMIN_USER).toBe('"alr_admin"');
    expect(environment.DATABASE_APP_USER).toBe('"alr_app"');
    expect(environment.DATABASE_SSL).toBe('"true"');
    expect(environment.APP_ENV).toBe(`"${place}"`);
    const master = container.Secrets.find(
      (item: { Name: string }) => item.Name === 'DATABASE_ADMIN_PASSWORD',
    );
    expect(JSON.stringify(master.ValueFrom)).toContain(':password::');
    // The running server never sees the owner's or the master's password.
    const server = JSON.stringify(taskDefinition('api').ContainerDefinitions);
    expect(server).not.toMatch(/DATABASE_ADMIN|alr_owner|OwnerPassword/);
  });

  it('keeps the migrate task out of S3 and Cognito, and its roles can read only the three database secrets', () => {
    expect(JSON.stringify(statementsOf(template, 'MigrateTaskRole'))).toBe(
      '[]',
    );
    const text = JSON.stringify(statementsOf(template, 'MigrateExecutionRole'));
    expect(text).not.toMatch(/s3:|cognito|origin|OriginSecret/i);
    const statements = statementsOf(template, 'MigrateExecutionRole');
    const reads = statements.find((s) =>
      asList(s.Action).includes('secretsmanager:GetSecretValue'),
    )!;
    expect(reads.Resource).toHaveLength(3);
    expect(JSON.stringify(reads.Resource)).toContain('OwnerPassword');
    expect(JSON.stringify(reads.Resource)).toContain('ServerPassword');
    expect(JSON.stringify(reads.Resource)).toContain(
      'DatabaseSecretAttachment',
    );
  });

  it('lets each start-up role open the database key for its own passwords only', () => {
    const decrypt = (role: string) => {
      const found = statementsOf(template, role).filter((s) =>
        asList(s.Action).some((action) => action.startsWith('kms:')),
      ) as (Statement & { Condition: unknown })[];

      expect(found).toHaveLength(1);
      expect(found[0]!.Action).toBe('kms:Decrypt');
      expect(JSON.stringify(found[0]!.Resource)).toContain('DatabaseKey');
      expect(found[0]!.Condition).toMatchObject({
        StringEquals: {
          'kms:ViaService': expect.stringContaining('secretsmanager.'),
        },
      });
      return JSON.stringify(found[0]!.Condition);
    };
    const server = decrypt('ExecutionRole');
    const migrate = decrypt('MigrateExecutionRole');

    expect(server).toContain('ServerPassword');
    expect(server).not.toContain('OwnerPassword');
    expect(server).not.toContain('DatabaseSecretAttachment');
    expect(migrate).toContain('OwnerPassword');
    expect(migrate).toContain('ServerPassword');
    expect(migrate).toContain('DatabaseSecretAttachment');
  });

  it('makes the origin secret itself, 48 letters and digits', () => {
    template.hasResourceProperties('AWS::SecretsManager::Secret', {
      Name: `alr/${place}/api/origin-secret`,
      GenerateSecretString: { PasswordLength: 48, ExcludePunctuation: true },
    });
  });

  it('makes the OpenAI key secret with a throwaway value, under the default key', () => {
    template.hasResourceProperties('AWS::SecretsManager::Secret', {
      Name: `alr/${place}/api/openai-key`,
      GenerateSecretString: { PasswordLength: 48, ExcludePunctuation: true },
    });
    const secret = Object.values(
      template.findResources('AWS::SecretsManager::Secret', {
        Properties: { Name: `alr/${place}/api/openai-key` },
      }),
    )[0]!;
    expect(secret.Properties.KmsKeyId).toBeUndefined();
    expect(secret.DeletionPolicy).toBe(production ? 'Retain' : 'Delete');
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

  it('lets the start-up role read only its own three secrets (origin, OpenAI key and server password) and pull its own image', () => {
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
    expect(secretReads.Resource).toHaveLength(3);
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
      `${names.taskRolePrefix}cleanup-execution`,
      `${names.taskRolePrefix}cleanup-task`,
      `${names.taskRolePrefix}execution`,
      `${names.taskRolePrefix}migrate-execution`,
      `${names.taskRolePrefix}migrate-task`,
      `${names.taskRolePrefix}task`,
      // Only for the nightly schedule: outside the prefix, so the deploy role cannot hand it to anything.
      `alr-${place}-cleanup-schedule`,
    ]);
    expect(taskDefinition('migrate').Family).toBe(names.migrateFamily);
    expect(taskDefinition('cleanup').Family).toBe(names.cleanUpFamily);
  });

  it('has one container in each definition, so the deploy can swap the image of the first and run the migration on the migrate one', () => {
    const containers = taskDefinition('api').ContainerDefinitions;

    expect(containers).toHaveLength(1);
    expect(containers[0].Name).toBe('api');
    expect(taskDefinition('migrate').ContainerDefinitions).toHaveLength(1);
    expect(taskDefinition('cleanup').ContainerDefinitions).toHaveLength(1);
    template.resourceCountIs('AWS::ECS::TaskDefinition', 3);
  });

  it('starts a new place from the first image', () => {
    for (const family of ['api', 'migrate', 'cleanup']) {
      const image = JSON.stringify(
        taskDefinition(family).ContainerDefinitions[0].Image,
      );

      expect(image).toContain(':bootstrap');
    }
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
    template.resourceCountIs('AWS::ECS::TaskDefinition', 3);
    template.resourceCountIs('AWS::SecretsManager::Secret', 4);
    template.resourceCountIs('AWS::ECS::Service', 0);
    template.resourceCountIs('AWS::Scheduler::Schedule', 0);
    template.resourceCountIs('AWS::ApplicationAutoScaling::ScalableTarget', 0);
  });
});

describe('api stack: the image of a place that already runs', () => {
  const store = '123456789012.dkr.ecr.eu-north-1.amazonaws.com/alr-preview-api';
  const tag = '0a453e5200000000000000000000000000000000';
  const imagesOf = (serverImage: string) =>
    Object.values(
      Template.fromStack(
        buildPlace('preview', { serverImage }).app.node.findChild(
          'alr-preview-api',
        ) as Stack,
      ).findResources('AWS::ECS::TaskDefinition'),
    ).map((task) =>
      JSON.stringify(task.Properties.ContainerDefinitions[0].Image),
    );

  it('puts the running image in the server, the migration and the clean-up', () => {
    const images = imagesOf(`${store}:${tag}`);

    expect(images).toHaveLength(3);
    for (const image of images) {
      expect(image).toContain(`:${tag}"`);
      expect(image).not.toContain('bootstrap');
    }
  });

  it.each([
    tag,
    'None',
    `${store}:`,
    `${store}:${tag} other`,
    `${store}@sha256:${'a'.repeat(64)}`,
    `${store.replace('preview', 'production')}:${tag}`,
    `${store.replace('123456789012', '999999999999')}:${tag}`,
  ])('refuses %s', (serverImage) => {
    expect(() => imagesOf(serverImage)).toThrow(/serverImage must be/);
  });
});

describe('api stack: push to phones (decision 0110)', () => {
  const applicationArn =
    'arn:aws:sns:eu-north-1:123456789012:app/APNS/alr-preview-ios';
  const stackWith = (arn?: string) =>
    Template.fromStack(
      buildPlace(
        'preview',
        arn === undefined ? {} : { pushApnsApplicationArn: arn },
      ).app.node.findChild('alr-preview-api') as Stack,
    );

  it('gives the server no push permission and no setting until the owner passes the application', () => {
    const template = stackWith();

    expect(JSON.stringify(statementsOf(template, 'TaskRole'))).not.toContain(
      'sns:',
    );
    expect(JSON.stringify(taskEnvironment(template))).not.toContain('PUSH_');
  });

  it('lets the server act only on that application and the endpoints under it', () => {
    const statements = statementsOf(stackWith(applicationArn), 'TaskRole');
    const sns = statements.filter((s) =>
      asList(s.Action).some((a) => a.startsWith('sns:')),
    );
    const create = sns.find((s) =>
      asList(s.Action).includes('sns:CreatePlatformEndpoint'),
    )!;
    const use = sns.find((s) => asList(s.Action).includes('sns:Publish'))!;

    expect(asList(create.Action)).toEqual(['sns:CreatePlatformEndpoint']);
    expect(create.Resource).toBe(applicationArn);
    expect(asList(use.Action).sort()).toEqual([
      'sns:DeleteEndpoint',
      'sns:Publish',
    ]);
    // SNS checks the application's address even for a publish to one phone.
    expect([...(use.Resource as string[])].sort()).toEqual([
      applicationArn,
      'arn:aws:sns:eu-north-1:123456789012:endpoint/APNS/alr-preview-ios/*',
    ]);
    expect(sns).toHaveLength(2);
  });

  it('tells the server which application to use, as a plain setting', () => {
    expect(taskEnvironment(stackWith(applicationArn))).toContainEqual({
      Name: 'PUSH_APNS_APPLICATION_ARN',
      Value: applicationArn,
    });
  });

  it.each([
    'arn:aws:sns:eu-north-1:999999999999:app/APNS/alr-preview-ios',
    'arn:aws:sns:me-central-1:123456789012:app/APNS/alr-preview-ios',
    'arn:aws:sns:eu-north-1:123456789012:topic-name',
    'arn:aws:sns:eu-north-1:123456789012:app/GCM/alr-preview-android',
    'arn:aws:sns:eu-north-1:123456789012:app/APNS/*',
  ])('refuses %s', (arn) => {
    expect(() => stackWith(arn)).toThrow(/pushApnsApplicationArn/);
  });
});
