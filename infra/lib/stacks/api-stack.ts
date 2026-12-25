import { CfnOutput, Duration, Fn, RemovalPolicy } from 'aws-cdk-lib';
import {
  SubnetType,
  type ISecurityGroup,
  type IVpc,
} from 'aws-cdk-lib/aws-ec2';
import { Repository, TagMutability } from 'aws-cdk-lib/aws-ecr';
import {
  AwsLogDriver,
  Cluster,
  ContainerImage,
  CpuArchitecture,
  FargateService,
  FargateTaskDefinition,
  OperatingSystemFamily,
  Protocol,
  type RuntimePlatform,
  Secret as TaskSecret,
} from 'aws-cdk-lib/aws-ecs';
import {
  Effect,
  PolicyStatement,
  Role,
  ServicePrincipal,
} from 'aws-cdk-lib/aws-iam';
import { Key } from 'aws-cdk-lib/aws-kms';
import { LogGroup, type RetentionDays } from 'aws-cdk-lib/aws-logs';
import type { DatabaseInstance } from 'aws-cdk-lib/aws-rds';
import type { IBucket } from 'aws-cdk-lib/aws-s3';
import type { IUserPool, IUserPoolClient } from 'aws-cdk-lib/aws-cognito';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import {
  DnsRecordType,
  PrivateDnsNamespace,
} from 'aws-cdk-lib/aws-servicediscovery';
import type { Construct } from 'constructs';
import type { EnvironmentConfig } from '../config/load-config.js';
import { deployNames } from '../config/deploy-names.js';
import { serverImageTag } from '../config/deploy-values.js';
import { suppress } from '../aspects/security-checks.js';
import { AlrStack, type AlrStackProps } from './alr-stack.js';
import { ApiAlarms } from './api-alarms.js';
import { ApiGateway } from './api-gateway.js';
import { CleanUpTask } from './cleanup-task.js';
import { DATABASE_USERS } from './data-stack.js';
import { mediaBucketName } from './media-stack.js';

export const SERVER_PORT = 3000;
/** Members' own folders: the server may also delete here, for account deletion (decision 0096). */
export const ACCOUNT_FOLDERS = ['updates', 'horses', 'profiles'] as const;
/** The public team and wins photos the admin manages: read and write only, never delete (decision 0096). */
export const PUBLIC_CONTENT_FOLDERS = [
  'content/trainers',
  'content/wins',
  'content/wins-news',
] as const;
/** The folders of the media bucket the server may touch; nothing else in it. */
export const MEDIA_FOLDERS = [
  ...ACCOUNT_FOLDERS,
  ...PUBLIC_CONTENT_FOLDERS,
] as const;
// The same check as the Docker file's own: ECS ignores a health check that is only written in the image.
const HEALTH_COMMAND = [
  'node',
  '-e',
  `fetch('http://127.0.0.1:${SERVER_PORT}/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))`,
];

// Built from the bucket's fixed name (not a cross-stack value), so the exception below can name each folder exactly.
const mediaObjectArn = (config: EnvironmentConfig, folder: string) =>
  `arn:aws:s3:::${mediaBucketName(config.name, config.account)}/${folder}`;

// SNS names a phone's endpoint after its application: app/APNS/<name> becomes endpoint/APNS/<name>/<random id>.
const pushEndpointsArn = (applicationArn: string) =>
  `${applicationArn.replace(':app/', ':endpoint/')}/*`;

export interface ApiStackProps extends AlrStackProps {
  vpc: IVpc;
  apiSecurityGroup: ISecurityGroup;
  database: DatabaseInstance;
  /** The key that encrypts the database and its passwords (data stack). Only its address crosses over, so the data stack never depends on this one. */
  databaseKeyArn: string;
  userPool: IUserPool;
  userPoolClient: IUserPoolClient;
  mediaBucket: IBucket;
}

// The server as a container on Fargate, plus the one-off task for database changes and the nightly clean-up. Plan: mobile/docs/decisions/0098-server-as-code.md.
export class ApiStack extends AlrStack {
  readonly repository: Repository;
  readonly cluster: Cluster;
  /** Missing only on the first deploy (-c withServer=false). */
  readonly service?: FargateService;
  readonly originSecret: Secret;
  readonly openAiKey: Secret;

  constructor(scope: Construct, props: ApiStackProps) {
    super(scope, 'api', props);
    const { config } = this;
    const names = deployNames(config);
    const removal = config.keepDataOnDelete
      ? RemovalPolicy.RETAIN
      : RemovalPolicy.DESTROY;

    // The first deploy uses -c withServer=false: the image store must hold a first image before a service can start from it.
    const withServer =
      String(this.node.tryGetContext('withServer')) !== 'false';

    this.repository = new Repository(this, 'Repository', {
      repositoryName: names.repository,
      imageScanOnPush: true,
      imageTagMutability: TagMutability.IMMUTABLE,
      lifecycleRules: [
        { description: 'Keep the last 30 images', maxImageCount: 30 },
      ],
      removalPolicy: removal,
      emptyOnDelete: !config.keepDataOnDelete,
    });

    const logGroup = new LogGroup(this, 'Logs', {
      logGroupName: `/alr/${config.name}/api`,
      retention: config.logRetentionDays as RetentionDays,
      removalPolicy: removal,
    });

    // The two passwords the migrate task puts on the database users. They sit in this stack, beside the roles that read them, but under the database's own key, like the master password (decision 0101).
    const ownerPassword = this.userPassword(props, 'owner', removal);
    const serverPassword = this.userPassword(props, 'server', removal);
    // The only secrets the server is given: ECS reads them when a task starts, our code never does. The owner's and the master's passwords go to the migrate task only.
    this.originSecret = new Secret(this, 'OriginSecret', {
      secretName: `alr/${config.name}/api/origin-secret`,
      description:
        'Header value API Gateway adds so the server knows a call came through it',
      generateSecretString: { passwordLength: 48, excludePunctuation: true },
      removalPolicy: removal,
    });
    // Made with a throwaway value so the server can start; the owner replaces it by hand with the real OpenAI key, which nobody here ever sees (decision 0111).
    this.openAiKey = new Secret(this, 'OpenAiKey', {
      secretName: `alr/${config.name}/api/openai-key`,
      description:
        'OpenAI key the server uses to write the Arabic of public content; the owner puts the real key here by hand',
      generateSecretString: { passwordLength: 48, excludePunctuation: true },
      removalPolicy: removal,
    });

    // The owner pushes the first image by hand; after that the deploy workflow brings each new one, and a deploy from here is told which one runs (decision 0098).
    const image = ContainerImage.fromEcrRepository(
      this.repository,
      serverImageTag(this, config, withServer),
    );
    const platform = {
      cpuArchitecture: CpuArchitecture.X86_64,
      operatingSystemFamily: OperatingSystemFamily.LINUX,
    };

    const serverTask = new FargateTaskDefinition(this, 'ServerTask', {
      family: names.taskFamily,
      cpu: config.serverCpu,
      memoryLimitMiB: config.serverMemoryMiB,
      runtimePlatform: platform,
      taskRole: this.namedRole('TaskRole', `${names.taskRolePrefix}task`),
      executionRole: this.namedRole(
        'ExecutionRole',
        `${names.taskRolePrefix}execution`,
      ),
    });
    this.grantServerAccess(serverTask, props);
    const pushApplicationArn = this.pushApplicationArn();
    if (pushApplicationArn !== undefined)
      this.grantPushAccess(serverTask, pushApplicationArn);
    this.allowDatabaseKey(serverTask, props, [serverPassword.secretArn]);
    serverTask.addContainer('api', {
      image,
      logging: this.logs(logGroup, 'api'),
      essential: true,
      portMappings: [{ containerPort: SERVER_PORT, protocol: Protocol.TCP }],
      environment: {
        NODE_ENV: 'production',
        // Tells the server which place it is, so sample data and test accounts are refused in production (decision 0100).
        APP_ENV: config.name,
        PORT: String(SERVER_PORT),
        DATABASE_SSL: 'true',
        // The address names the server's own database user and holds no password; the password is the secret below.
        DATABASE_URL: this.databaseAddress(
          props.database,
          DATABASE_USERS.server,
        ),
        // One server in front (API Gateway); the real visitor address is the one it adds.
        TRUSTED_PROXIES: '1',
        AWS_REGION: this.region,
        COGNITO_USER_POOL_ID: props.userPool.userPoolId,
        COGNITO_CLIENT_ID: props.userPoolClient.userPoolClientId,
        MEDIA_BUCKET: props.mediaBucket.bucketName,
        // Only set once the owner made the platform application, so the server knows push is available.
        ...(pushApplicationArn === undefined
          ? {}
          : { PUSH_APNS_APPLICATION_ARN: pushApplicationArn }),
      },
      secrets: {
        DATABASE_PASSWORD: TaskSecret.fromSecretsManager(serverPassword),
        ORIGIN_SECRET: TaskSecret.fromSecretsManager(this.originSecret),
        OPENAI_API_KEY: TaskSecret.fromSecretsManager(this.openAiKey),
      },
      healthCheck: {
        command: HEALTH_COMMAND,
        interval: Duration.seconds(15),
        timeout: Duration.seconds(3),
        retries: 3,
        startPeriod: Duration.seconds(30),
      },
    });

    const migrateTask = this.addMigrateTask(props, image, platform, removal, {
      owner: ownerPassword,
      server: serverPassword,
    });

    this.cluster = new Cluster(this, 'Cluster', {
      clusterName: names.cluster,
      vpc: props.vpc,
    });

    const cleanUp = this.addCleanUpTask(props, {
      image,
      platform,
      password: serverPassword,
      pushApplicationArn,
      scheduled: withServer,
    });

    let gateway: ApiGateway | undefined;
    if (withServer) {
      this.service = this.addService(serverTask, props);
      gateway = new ApiGateway(this, 'Gateway', {
        config,
        vpc: props.vpc,
        serverSecurityGroup: props.apiSecurityGroup,
        serverPort: SERVER_PORT,
        service: this.service,
        originSecret: this.originSecret,
        certificateArn: this.node.tryGetContext('apiCertificateArn') as
          string | undefined,
      });
      new CfnOutput(this, 'ApiUrl', { value: gateway.stage.url });
      if (gateway.domainTarget !== undefined)
        new CfnOutput(this, 'ApiDomainTarget', {
          value: gateway.domainTarget,
        });
    }

    const alarms = new ApiAlarms(this, 'Alarms', {
      config,
      database: props.database,
      serverLogs: logGroup,
      cleanUpLogs: withServer ? cleanUp.logGroup : undefined,
      service: this.service,
      gateway,
      email: this.node.tryGetContext('alarmEmail') as string | undefined,
    });
    new CfnOutput(this, 'AlarmTopicArn', { value: alarms.topic.topicArn });

    this.excuseSmallPlaces(
      serverTask,
      migrateTask,
      cleanUp.definition,
      pushApplicationArn,
    );
    this.printAddresses(props);
  }

  // The service starts copies, so it comes only once an image exists (see withServer in the constructor).
  private addService(serverTask: FargateTaskDefinition, props: ApiStackProps) {
    const { config } = this;
    const names = deployNames(config);
    // The private name API Gateway's connection finds the server by; its hosted zone costs about half a dollar a month.
    const namespace = new PrivateDnsNamespace(this, 'Namespace', {
      name: `alr-${config.name}.internal`,
      vpc: props.vpc,
    });

    const service = new FargateService(this, 'Service', {
      serviceName: names.service,
      cluster: this.cluster,
      taskDefinition: serverTask,
      // No NAT Gateway, so the task needs its own address to reach AWS; its door lets in only API Gateway's connection (decision 0094).
      assignPublicIp: true,
      vpcSubnets: { subnetType: SubnetType.PUBLIC },
      securityGroups: [props.apiSecurityGroup],
      minHealthyPercent: 100,
      maxHealthyPercent: 200,
      circuitBreaker: { rollback: true },
      enableExecuteCommand: false,
      cloudMapOptions: {
        cloudMapNamespace: namespace,
        name: 'api',
        dnsRecordType: DnsRecordType.SRV,
        containerPort: SERVER_PORT,
        dnsTtl: Duration.seconds(10),
      },
    });
    service
      .autoScaleTaskCount({
        minCapacity: config.serverTasks.min,
        maxCapacity: config.serverTasks.max,
      })
      .scaleOnCpuUtilization('Cpu', {
        targetUtilizationPercent: 60,
        scaleInCooldown: Duration.minutes(5),
        scaleOutCooldown: Duration.minutes(1),
      });
    return service;
  }

  // Fixed names, so the deploy role can be allowed to hand exactly these two roles to ECS and no others.
  private namedRole(id: string, roleName: string) {
    return new Role(this, id, {
      roleName,
      assumedBy: new ServicePrincipal('ecs-tasks.amazonaws.com'),
    });
  }

  private logs(logGroup: LogGroup, prefix: string) {
    return new AwsLogDriver({ logGroup, streamPrefix: prefix });
  }

  // The key is known here only by its address, so the data stack never depends on this one; that is why the permission to open the passwords is written out and not left to CDK. It names the secrets, so the role can open no others with it.
  private allowDatabaseKey(
    task: FargateTaskDefinition,
    props: ApiStackProps,
    secretArns: string[],
  ) {
    task.executionRole!.addToPrincipalPolicy(
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ['kms:Decrypt'],
        resources: [props.databaseKeyArn],
        conditions: {
          StringEquals: {
            'kms:ViaService': `secretsmanager.${this.region}.amazonaws.com`,
            'kms:EncryptionContext:SecretARN': secretArns,
          },
        },
      }),
    );
  }

  // A generated password for one of the two users the migrate task makes.
  private userPassword(
    props: ApiStackProps,
    user: 'owner' | 'server',
    removal: RemovalPolicy,
  ) {
    return new Secret(
      this,
      `${user === 'owner' ? 'Owner' : 'Server'}Password`,
      {
        secretName: `alr/${this.config.name}/database/${user}`,
        description: `Password of the database user ${DATABASE_USERS[user]}; the migrate task sets it on the user at every release`,
        encryptionKey: Key.fromKeyArn(
          this,
          `${user}KeyRef`,
          props.databaseKeyArn,
        ),
        generateSecretString: { passwordLength: 32, excludePunctuation: true },
        removalPolicy: removal,
      },
    );
  }

  // The address without a password, so it can be a plain setting; the password comes from a secret (backend/docs/deploy.md).
  private databaseAddress(database: DatabaseInstance, user: string) {
    return `postgres://${user}@${database.dbInstanceEndpointAddress}:${database.dbInstanceEndpointPort}/alr`;
  }

  // The one-off task that changes the database. It has its own definition because it holds the master and owner passwords, which the running server must never have (decision 0101); its roles can use no S3 and no Cognito.
  private addMigrateTask(
    props: ApiStackProps,
    image: ContainerImage,
    platform: RuntimePlatform,
    removal: RemovalPolicy,
    passwords: { owner: Secret; server: Secret },
  ) {
    const { config } = this;
    const names = deployNames(config);
    const masterSecret = Secret.fromSecretCompleteArn(
      this,
      'MasterPassword',
      props.database.secret!.secretArn,
    );
    const logGroup = new LogGroup(this, 'MigrateLogs', {
      logGroupName: `/alr/${config.name}/migrate`,
      retention: config.logRetentionDays as RetentionDays,
      removalPolicy: removal,
    });
    const task = new FargateTaskDefinition(this, 'MigrateTask', {
      family: names.migrateFamily,
      cpu: 256,
      memoryLimitMiB: 512,
      runtimePlatform: platform,
      taskRole: this.namedRole(
        'MigrateTaskRole',
        `${names.taskRolePrefix}migrate-task`,
      ),
      executionRole: this.namedRole(
        'MigrateExecutionRole',
        `${names.taskRolePrefix}migrate-execution`,
      ),
    });
    task.addContainer('migrate', {
      image,
      logging: this.logs(logGroup, 'migrate'),
      essential: true,
      // The same command the deploy workflow gives it; other commands (first admin, seeds) are run with an override.
      command: ['node', 'dist/database/migrate.command.js'],
      environment: {
        NODE_ENV: 'production',
        APP_ENV: config.name,
        DATABASE_SSL: 'true',
        DATABASE_URL: this.databaseAddress(
          props.database,
          DATABASE_USERS.owner,
        ),
        DATABASE_ADMIN_USER: DATABASE_USERS.master,
        DATABASE_APP_USER: DATABASE_USERS.server,
      },
      secrets: {
        DATABASE_PASSWORD: TaskSecret.fromSecretsManager(passwords.owner),
        DATABASE_APP_PASSWORD: TaskSecret.fromSecretsManager(passwords.server),
        // Read from the secret RDS made, at the moment the task starts, so there is no copy to go stale when the master password changes.
        DATABASE_ADMIN_PASSWORD: TaskSecret.fromSecretsManager(
          masterSecret,
          'password',
        ),
      },
    });
    this.allowDatabaseKey(task, props, [
      masterSecret.secretArn,
      passwords.owner.secretArn,
      passwords.server.secretArn,
    ]);
    return task;
  }

  // The nightly clean-up: the server's image, database user and front door, but its own roles (decision 0122).
  private addCleanUpTask(
    props: ApiStackProps,
    from: {
      image: ContainerImage;
      platform: RuntimePlatform;
      password: Secret;
      pushApplicationArn: string | undefined;
      scheduled: boolean;
    },
  ) {
    const { config } = this;
    const { pushApplicationArn } = from;
    const cleanUp = new CleanUpTask(this, 'CleanUp', {
      config,
      cluster: this.cluster,
      vpc: props.vpc,
      securityGroup: props.apiSecurityGroup,
      image: from.image,
      platform: from.platform,
      environment: {
        NODE_ENV: 'production',
        APP_ENV: config.name,
        DATABASE_SSL: 'true',
        DATABASE_URL: this.databaseAddress(
          props.database,
          DATABASE_USERS.server,
        ),
        AWS_REGION: this.region,
        MEDIA_BUCKET: props.mediaBucket.bucketName,
        ...(pushApplicationArn === undefined
          ? {}
          : { PUSH_APNS_APPLICATION_ARN: pushApplicationArn }),
      },
      databasePassword: from.password,
      mediaBucket: props.mediaBucket,
      looksInto: [...ACCOUNT_FOLDERS, 'content'].map((folder) => `${folder}/*`),
      memberFiles: ACCOUNT_FOLDERS.map((folder) =>
        mediaObjectArn(config, `${folder}/*`),
      ),
      pushEndpoints:
        pushApplicationArn === undefined
          ? undefined
          : pushEndpointsArn(pushApplicationArn),
      scheduled: from.scheduled,
    });
    this.allowDatabaseKey(cleanUp.definition, props, [from.password.secretArn]);
    return cleanUp;
  }

  // The owner makes the platform application by hand and passes its address with -c pushApnsApplicationArn=...; it holds the account number, so it is never written in the repository (decision 0110).
  private pushApplicationArn(): string | undefined {
    const value = this.node.tryGetContext('pushApnsApplicationArn') as
      string | undefined;
    if (value === undefined || value === '') return undefined;
    const { account, region } = this.config;
    const pattern = new RegExp(
      `^arn:aws:sns:${region}:${account}:app/APNS(_SANDBOX)?/[A-Za-z0-9_.-]{1,256}$`,
    );
    if (!pattern.test(value))
      throw new Error(
        `pushApnsApplicationArn must be an SNS Apple platform application in ${region} of this account, like arn:aws:sns:${region}:<account>:app/APNS/<name>.`,
      );
    return value;
  }

  // Only the steps the server takes for a phone, and only on this one application and its own endpoints (decision 0110).
  private grantPushAccess(task: FargateTaskDefinition, applicationArn: string) {
    const endpointsArn = pushEndpointsArn(applicationArn);
    task.taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ['sns:CreatePlatformEndpoint'],
        resources: [applicationArn],
      }),
    );
    task.taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: [
          'sns:GetEndpointAttributes',
          'sns:SetEndpointAttributes',
          'sns:DeleteEndpoint',
          'sns:Publish',
        ],
        resources: [endpointsArn],
      }),
    );
  }

  // Exactly what the server code calls: signed links on six folders (delete only in the three account folders), and four Cognito admin steps on its own pool.
  private grantServerAccess(task: FargateTaskDefinition, props: ApiStackProps) {
    const { mediaBucket, userPool } = props;
    const folders = MEDIA_FOLDERS.map((folder) => `${folder}/*`);
    const objectArns = (list: readonly string[]) =>
      list.map((folder) => mediaObjectArn(this.config, `${folder}/*`));
    task.taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
        resources: objectArns(ACCOUNT_FOLDERS),
      }),
    );
    // The admin's public photos are never deleted by the server, so the role cannot delete them either.
    task.taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ['s3:GetObject', 's3:PutObject'],
        resources: objectArns(PUBLIC_CONTENT_FOLDERS),
      }),
    );
    // Without it S3 answers 403 for a file that is not there, and the app shows a server error (aws-setup.md, "Why ListBucket").
    task.taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ['s3:ListBucket'],
        resources: [mediaBucket.bucketArn],
        conditions: { StringLike: { 's3:prefix': folders } },
      }),
    );
    task.taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: [
          'cognito-idp:AdminCreateUser',
          'cognito-idp:AdminDeleteUser',
          'cognito-idp:AdminDisableUser',
          'cognito-idp:AdminUserGlobalSignOut',
        ],
        resources: [userPool.userPoolArn],
      }),
    );
  }

  // Each exception sits next to its resource and says why it is safe (infra/CLAUDE.md).
  private excuseSmallPlaces(
    serverTask: FargateTaskDefinition,
    migrateTask: FargateTaskDefinition,
    cleanUpTask: FargateTaskDefinition,
    pushApplicationArn: string | undefined,
  ) {
    suppress(serverTask, {
      id: 'AwsSolutions-ECS2',
      reason:
        'The listed settings are public names and switches, never secrets: the database address holds no password, and the passwords, the origin secret and the OpenAI key come from Secrets Manager.',
    });
    suppress(migrateTask, {
      id: 'AwsSolutions-ECS2',
      reason:
        'The listed settings are public names and switches, never secrets: the database address holds no password, and the three passwords come from Secrets Manager.',
    });
    for (const task of [serverTask, migrateTask, cleanUpTask])
      suppress(task.executionRole!.node.findChild('DefaultPolicy'), {
        id: 'AwsSolutions-IAM5[Resource::*]',
        reason:
          'ECR hands out its pull token only for all repositories (GetAuthorizationToken has no narrower resource); the image pull itself is limited to our one repository.',
      });
    for (const folder of MEDIA_FOLDERS) {
      suppress(serverTask.taskRole.node.findChild('DefaultPolicy'), {
        id: `AwsSolutions-IAM5[Resource::${mediaObjectArn(this.config, `${folder}/*`)}]`,
        reason: `Files are named by their own id inside the ${folder} folder, so the server needs every file there and no other folder.`,
      });
    }
    if (pushApplicationArn !== undefined)
      suppress(serverTask.taskRole.node.findChild('DefaultPolicy'), {
        id: `AwsSolutions-IAM5[Resource::${pushEndpointsArn(pushApplicationArn)}]`,
        reason:
          'SNS gives each phone its own endpoint with a random id, so the server needs every endpoint of this one application and no other.',
      });
    suppress(this.cluster, {
      id: 'AwsSolutions-ECS4',
      reason:
        'Container Insights bills every metric it makes; the plain CPU and memory metrics and our alarms are enough at this size.',
    });
    for (const id of ['OwnerPassword', 'ServerPassword'])
      suppress(this.node.findChild(id), {
        id: 'AwsSolutions-SMG4',
        reason:
          'The migrate task sets the database password from this secret at every release, so changing the secret and releasing is the rotation; the owner does it by hand (backend/docs/deploy.md).',
      });
    suppress(this.openAiKey, {
      id: 'AwsSolutions-SMG4',
      reason:
        'An OpenAI key cannot be rotated by AWS; the owner replaces it by hand in OpenAI and here, then restarts the server (mobile/docs/aws-setup.md).',
    });
    suppress(this.originSecret, {
      id: 'AwsSolutions-SMG4',
      reason:
        'The same value sits in API Gateway and in the server, so a change needs a gateway deploy and a server restart together; the owner does it by hand with the steps in infra/README.md.',
    });
  }

  private printAddresses(props: ApiStackProps) {
    new CfnOutput(this, 'RepositoryUri', {
      value: this.repository.repositoryUri,
    });
    new CfnOutput(this, 'ClusterName', { value: this.cluster.clusterName });
    new CfnOutput(this, 'ServiceName', {
      value: deployNames(this.config).service,
    });
    new CfnOutput(this, 'TaskDefinitionFamily', {
      value: deployNames(this.config).taskFamily,
    });
    new CfnOutput(this, 'PublicSubnetIds', {
      value: Fn.join(
        ',',
        props.vpc.selectSubnets({ subnetType: SubnetType.PUBLIC }).subnetIds,
      ),
    });
    new CfnOutput(this, 'ServerSecurityGroupId', {
      value: props.apiSecurityGroup.securityGroupId,
    });
  }
}
