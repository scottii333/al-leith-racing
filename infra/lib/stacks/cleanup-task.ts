import {
  SubnetType,
  type ISecurityGroup,
  type IVpc,
} from 'aws-cdk-lib/aws-ec2';
import {
  AwsLogDriver,
  FargateTaskDefinition,
  Secret as TaskSecret,
  type ContainerImage,
  type ICluster,
  type RuntimePlatform,
} from 'aws-cdk-lib/aws-ecs';
import { PolicyStatement, Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { LogGroup, type RetentionDays } from 'aws-cdk-lib/aws-logs';
import type { IBucket } from 'aws-cdk-lib/aws-s3';
import { CfnSchedule } from 'aws-cdk-lib/aws-scheduler';
import type { ISecret } from 'aws-cdk-lib/aws-secretsmanager';
import { RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { suppress } from '../aspects/security-checks.js';
import { deployNames } from '../config/deploy-names.js';
import type { EnvironmentConfig } from '../config/load-config.js';

const CONTAINER = 'cleanup';

export interface CleanUpTaskProps {
  config: EnvironmentConfig;
  cluster: ICluster;
  vpc: IVpc;
  securityGroup: ISecurityGroup;
  image: ContainerImage;
  platform: RuntimePlatform;
  /** Plain settings only; the database password is the one secret. */
  environment: Record<string, string>;
  databasePassword: ISecret;
  mediaBucket: IBucket;
  /** The folders it looks into, as "updates/*". */
  looksInto: string[];
  /** The members' files, by their full address: the only ones it may ever delete. */
  memberFiles: string[];
  /** The push application's address at SNS and the phones' addresses under it; missing until push is set up. */
  pushAddresses?: string[];
  /** False on the first deploy, when there is no image to start from. */
  scheduled: boolean;
}

// Every night a small task looks for files, read notifications and unused phones that nobody needs (mobile/docs/decisions/0122-nightly-clean-up.md).
export class CleanUpTask extends Construct {
  readonly definition: FargateTaskDefinition;
  readonly logGroup: LogGroup;

  constructor(scope: Construct, id: string, props: CleanUpTaskProps) {
    super(scope, id);
    const { config } = props;
    const names = deployNames(config);

    this.logGroup = new LogGroup(this, 'Logs', {
      logGroupName: `/alr/${config.name}/cleanup`,
      retention: config.logRetentionDays as RetentionDays,
      removalPolicy: config.keepDataOnDelete
        ? RemovalPolicy.RETAIN
        : RemovalPolicy.DESTROY,
    });

    // Names that start like the server's, so the deploy role may hand them to ECS and nothing more.
    const role = (roleId: string, end: string) =>
      new Role(this, roleId, {
        roleName: `${names.taskRolePrefix}cleanup-${end}`,
        assumedBy: new ServicePrincipal('ecs-tasks.amazonaws.com'),
      });
    this.definition = new FargateTaskDefinition(this, 'Task', {
      family: names.cleanUpFamily,
      cpu: 256,
      memoryLimitMiB: 512,
      runtimePlatform: props.platform,
      taskRole: role('TaskRole', 'task'),
      executionRole: role('ExecutionRole', 'execution'),
    });
    this.definition.addContainer(CONTAINER, {
      image: props.image,
      logging: new AwsLogDriver({
        logGroup: this.logGroup,
        streamPrefix: CONTAINER,
      }),
      essential: true,
      command: ['node', 'dist/cleanup/cleanup.command.js'],
      environment: props.environment,
      secrets: {
        DATABASE_PASSWORD: TaskSecret.fromSecretsManager(
          props.databasePassword,
        ),
      },
    });
    suppress(this.definition, {
      id: 'AwsSolutions-ECS2',
      reason:
        'The listed settings are public names and switches, never secrets: the database address holds no password, and the password comes from Secrets Manager.',
    });

    this.allowLooking(props);
    if (config.cleanUpDeletes) this.allowDeleting(props);
    if (props.scheduled) this.addSchedule(props);
  }

  // Names and dates only: it never opens a file.
  private allowLooking({ mediaBucket, looksInto }: CleanUpTaskProps) {
    this.definition.taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        actions: ['s3:ListBucket'],
        resources: [mediaBucket.bucketArn],
        conditions: { StringLike: { 's3:prefix': looksInto } },
      }),
    );
  }

  // A second lock for files and phones: a place that only reports has no permission to delete them.
  // Rows in the database have one lock, the setting: the task signs in with the server's own database user.
  private allowDeleting({ memberFiles, pushAddresses }: CleanUpTaskProps) {
    const { taskRole } = this.definition;
    taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        actions: ['s3:DeleteObject'],
        resources: memberFiles,
      }),
    );
    for (const files of memberFiles)
      suppress(taskRole.node.findChild('DefaultPolicy'), {
        id: `AwsSolutions-IAM5[Resource::${files}]`,
        reason:
          'Files are named by their own id inside this folder of the members, so the clean-up needs every file there and no other folder.',
      });
    if (pushAddresses === undefined) return;
    taskRole.addToPrincipalPolicy(
      new PolicyStatement({
        actions: ['sns:DeleteEndpoint'],
        resources: pushAddresses,
      }),
    );
    for (const address of pushAddresses.filter((arn) => arn.endsWith('/*')))
      suppress(taskRole.node.findChild('DefaultPolicy'), {
        id: `AwsSolutions-IAM5[Resource::${address}]`,
        reason:
          'SNS gives each phone its own endpoint with a random id, so the clean-up needs every endpoint of this one application and no other.',
      });
  }

  private addSchedule(props: CleanUpTaskProps) {
    const { config, cluster, vpc, securityGroup } = props;
    const { account, region } = config;
    const names = deployNames(config);
    // Without a number AWS takes the newest copy, so the run uses the image the deploy workflow put in last.
    const family = `arn:aws:ecs:${region}:${account}:task-definition/${names.cleanUpFamily}`;
    const role = this.scheduleRole(props, family);

    const schedule = new CfnSchedule(this, 'Schedule', {
      name: names.cleanUpFamily,
      description:
        'Every night: count, and when switched on delete, what nobody needs any more (decision 0122)',
      // 03:40 in the UAE: after the nightly database backup and the Sunday maintenance.
      scheduleExpression: 'cron(40 23 * * ? *)',
      scheduleExpressionTimezone: 'UTC',
      flexibleTimeWindow: { mode: 'OFF' },
      target: {
        arn: cluster.clusterArn,
        roleArn: role.roleArn,
        ecsParameters: {
          taskDefinitionArn: family,
          launchType: 'FARGATE',
          taskCount: 1,
          networkConfiguration: {
            awsvpcConfiguration: {
              // No NAT Gateway, so the task needs its own address to reach AWS; the server's door lets nobody else in.
              assignPublicIp: 'ENABLED',
              subnets: vpc.selectSubnets({ subnetType: SubnetType.PUBLIC })
                .subnetIds,
              securityGroups: [securityGroup.securityGroupId],
            },
          },
        },
        // The switch is given here and not in the definition, so turning it on changes one schedule and no task.
        input: JSON.stringify({
          containerOverrides: [
            {
              name: CONTAINER,
              environment: [
                {
                  name: 'CLEAN_UP_DELETES',
                  value: String(config.cleanUpDeletes),
                },
              ],
            },
          ],
        }),
        retryPolicy: {
          maximumRetryAttempts: 3,
          maximumEventAgeInSeconds: 3600,
        },
      },
    });
    schedule.node.addDependency(this.definition, role);
  }

  // May start this one task in this one cluster, and hand it only its own two roles.
  private scheduleRole(props: CleanUpTaskProps, family: string) {
    const { config, cluster } = props;
    const role = new Role(this, 'ScheduleRole', {
      roleName: `alr-${config.name}-cleanup-schedule`,
      assumedBy: new ServicePrincipal('scheduler.amazonaws.com', {
        conditions: {
          StringEquals: {
            'aws:SourceAccount': config.account,
            // AWS checks the group here, not the schedule itself.
            'aws:SourceArn': `arn:aws:scheduler:${config.region}:${config.account}:schedule-group/default`,
          },
        },
      }),
    });
    role.addToPolicy(
      new PolicyStatement({
        actions: ['ecs:RunTask'],
        resources: [family, `${family}:*`],
        conditions: { ArnEquals: { 'ecs:cluster': cluster.clusterArn } },
      }),
    );
    role.addToPolicy(
      new PolicyStatement({
        actions: ['iam:PassRole'],
        resources: [
          this.definition.taskRole.roleArn,
          this.definition.executionRole!.roleArn,
        ],
        conditions: {
          StringEquals: { 'iam:PassedToService': 'ecs-tasks.amazonaws.com' },
        },
      }),
    );
    suppress(role.node.findChild('DefaultPolicy'), {
      id: `AwsSolutions-IAM5[Resource::${family}:*]`,
      reason:
        'Every deploy makes a new numbered copy of this one definition, so the schedule may start any number of it and no other task.',
    });
    return role;
  }
}
