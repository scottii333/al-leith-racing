import {
  CfnOutput,
  Duration,
  Fn,
  RemovalPolicy,
  SecretValue,
} from 'aws-cdk-lib';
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
  Secret as TaskSecret,
} from 'aws-cdk-lib/aws-ecs';
import {
  Effect,
  PolicyStatement,
  Role,
  ServicePrincipal,
} from 'aws-cdk-lib/aws-iam';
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
import { suppress } from '../aspects/security-checks.js';
import { AlrStack, type AlrStackProps } from './alr-stack.js';
import { ApiAlarms } from './api-alarms.js';
import { ApiGateway } from './api-gateway.js';
import { mediaBucketName } from './media-stack.js';

export const SERVER_PORT = 3000;
export const FIRST_IMAGE_TAG = 'bootstrap';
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

export interface ApiStackProps extends AlrStackProps {
  vpc: IVpc;
  apiSecurityGroup: ISecurityGroup;
  database: DatabaseInstance;
  userPool: IUserPool;
  userPoolClient: IUserPoolClient;
  mediaBucket: IBucket;
}

// The server as a container on Fargate, plus the one-off task for database changes. Plan: mobile/docs/decisions/0098-server-as-code.md.
export class ApiStack extends AlrStack {
  readonly repository: Repository;
  readonly cluster: Cluster;
  /** Missing only on the first deploy (-c withServer=false). */
  readonly service?: FargateService;
  readonly originSecret: Secret;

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

    // The only secrets the server and the one-off task are given: ECS reads them when a task starts, our code never does.
    const databaseUrl = this.databaseUrlSecret(props.database, removal);
    this.originSecret = new Secret(this, 'OriginSecret', {
      secretName: `alr/${config.name}/api/origin-secret`,
      description:
        'Header value API Gateway adds so the server knows a call came through it',
      generateSecretString: { passwordLength: 48, excludePunctuation: true },
      removalPolicy: removal,
    });

    // The owner pushes this first image by hand; after that the deploy workflow puts each new image in a new copy of the definition (decision 0099).
    const image = ContainerImage.fromEcrRepository(
      this.repository,
      FIRST_IMAGE_TAG,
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
        // One server in front (API Gateway); the real visitor address is the one it adds.
        TRUSTED_PROXIES: '1',
        AWS_REGION: this.region,
        COGNITO_USER_POOL_ID: props.userPool.userPoolId,
        COGNITO_CLIENT_ID: props.userPoolClient.userPoolClientId,
        MEDIA_BUCKET: props.mediaBucket.bucketName,
      },
      secrets: {
        DATABASE_URL: TaskSecret.fromSecretsManager(databaseUrl),
        ORIGIN_SECRET: TaskSecret.fromSecretsManager(this.originSecret),
      },
      healthCheck: {
        command: HEALTH_COMMAND,
        interval: Duration.seconds(15),
        timeout: Duration.seconds(3),
        retries: 3,
        startPeriod: Duration.seconds(30),
      },
    });

    this.cluster = new Cluster(this, 'Cluster', {
      clusterName: names.cluster,
      vpc: props.vpc,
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
      service: this.service,
      gateway,
      email: this.node.tryGetContext('alarmEmail') as string | undefined,
    });
    new CfnOutput(this, 'AlarmTopicArn', { value: alarms.topic.topicArn });

    this.excuseSmallPlaces(serverTask);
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

  // The server's address for the database, made by CloudFormation from the generated password, so nobody types or sees it.
  private databaseUrlSecret(
    database: DatabaseInstance,
    removal: RemovalPolicy,
  ) {
    const generated = database.secret!;
    const part = (key: string) =>
      generated.secretValueFromJson(key).unsafeUnwrap();
    return new Secret(this, 'DatabaseUrl', {
      secretName: `alr/${this.config.name}/api/database-url`,
      description:
        'The address the server and the one-off task use to reach the database',
      secretStringValue: SecretValue.unsafePlainText(
        Fn.join('', [
          'postgres://',
          part('username'),
          ':',
          part('password'),
          '@',
          database.dbInstanceEndpointAddress,
          ':',
          database.dbInstanceEndpointPort,
          '/',
          part('dbname'),
        ]),
      ),
      removalPolicy: removal,
    });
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
  private excuseSmallPlaces(serverTask: FargateTaskDefinition) {
    suppress(serverTask, {
      id: 'AwsSolutions-ECS2',
      reason:
        'The listed settings are public names and switches, never secrets; the database address and the origin secret come from Secrets Manager.',
    });
    suppress(serverTask.executionRole!.node.findChild('DefaultPolicy'), {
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
    suppress(this.cluster, {
      id: 'AwsSolutions-ECS4',
      reason:
        'Container Insights bills every metric it makes; the plain CPU and memory metrics and our alarms are enough at this size.',
    });
    suppress(this.originSecret, {
      id: 'AwsSolutions-SMG4',
      reason:
        'The same value sits in API Gateway and in the server, so a change needs a gateway deploy and a server restart together; the owner does it by hand with the steps in infra/README.md.',
    });
    suppress(this.node.findChild('DatabaseUrl'), {
      id: 'AwsSolutions-SMG4',
      reason:
        'It follows the database password, which the owner rotates by hand until a private path to Secrets Manager exists (decision 0094).',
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
