import { Duration } from 'aws-cdk-lib';
import {
  Alarm,
  ComparisonOperator,
  TreatMissingData,
  type IMetric,
} from 'aws-cdk-lib/aws-cloudwatch';
import { SnsAction } from 'aws-cdk-lib/aws-cloudwatch-actions';
import { PolicyStatement, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import type { FargateService } from 'aws-cdk-lib/aws-ecs';
import {
  FilterPattern,
  MetricFilter,
  type ILogGroup,
} from 'aws-cdk-lib/aws-logs';
import type { DatabaseInstance } from 'aws-cdk-lib/aws-rds';
import { Topic } from 'aws-cdk-lib/aws-sns';
import { EmailSubscription } from 'aws-cdk-lib/aws-sns-subscriptions';
import { Construct } from 'constructs';
import { suppress } from '../aspects/security-checks.js';
import type { EnvironmentConfig } from '../config/load-config.js';
import type { ApiGateway } from './api-gateway.js';

const GIB = 1024 ** 3;

export interface ApiAlarmsProps {
  config: EnvironmentConfig;
  database: DatabaseInstance;
  serverLogs: ILogGroup;
  /** Missing only on the first deploy, before the clean-up is scheduled. */
  cleanUpLogs?: ILogGroup;
  /** Missing only on the first deploy, before the service exists. */
  service?: FargateService;
  gateway?: ApiGateway;
  /** Where the alarm mails go; without it the owner subscribes to the topic by hand. */
  email?: string;
}

// One topic and the alarms that matter for a small members-only app. Plan: mobile/docs/decisions/0098-server-as-code.md.
export class ApiAlarms extends Construct {
  readonly topic: Topic;
  private readonly place: string;

  constructor(scope: Construct, id: string, props: ApiAlarmsProps) {
    super(scope, id);
    const { config } = props;
    this.place = config.name;

    this.topic = new Topic(this, 'Topic', {
      topicName: `alr-${config.name}-alarms`,
      displayName: `Al Leith Racing ${config.name} alarms`,
      enforceSSL: true,
    });
    suppress(this.topic, {
      id: 'AwsSolutions-SNS2',
      reason:
        'The topic carries only alarm names and numbers, and CloudWatch cannot use the AWS-made SNS key; our own key would cost about a dollar a month for no secret.',
    });
    // Our own topic policy replaces SNS's default one, so CloudWatch must be let in by name, and only for this place's alarms.
    this.topic.addToResourcePolicy(
      new PolicyStatement({
        sid: 'AllowThisPlacesAlarms',
        principals: [new ServicePrincipal('cloudwatch.amazonaws.com')],
        actions: ['sns:Publish'],
        resources: [this.topic.topicArn],
        conditions: {
          StringEquals: { 'aws:SourceAccount': config.account },
          ArnLike: {
            'aws:SourceArn': `arn:aws:cloudwatch:${config.region}:${config.account}:alarm:alr-${config.name}-*`,
          },
        },
      }),
    );
    if (props.email !== undefined)
      this.topic.addSubscription(new EmailSubscription(props.email));

    this.databaseAlarms(props);
    this.cognitoAlarm(props);
    this.storageAlarm(props);
    if (props.cleanUpLogs) this.cleanUpAlarm(props.cleanUpLogs);
    if (props.service) this.serverAlarms(props.service);
    if (props.gateway) this.gatewayAlarms(props.gateway);
  }

  private alarm(
    id: string,
    description: string,
    metric: IMetric,
    threshold: number,
    options: {
      periods: number;
      comparison?: ComparisonOperator;
      missing?: TreatMissingData;
    },
  ) {
    const alarm = new Alarm(this, id, {
      alarmName: `alr-${this.place}-${id}`,
      alarmDescription: description,
      metric,
      threshold,
      evaluationPeriods: options.periods,
      datapointsToAlarm: options.periods,
      comparisonOperator:
        options.comparison ??
        ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: options.missing ?? TreatMissingData.NOT_BREACHING,
    });
    alarm.addAlarmAction(new SnsAction(this.topic));
    return alarm;
  }

  private databaseAlarms({ config, database }: ApiAlarmsProps) {
    const five = Duration.minutes(5);
    this.alarm(
      'DatabaseBusy',
      'The database CPU stayed above 80 percent for 15 minutes: look for a slow query or move up one size.',
      database.metricCPUUtilization({ period: five }),
      80,
      { periods: 3 },
    );
    this.alarm(
      'DatabaseLowMemory',
      'The database has under 100 MB of free memory for 15 minutes: move up one size.',
      database.metricFreeableMemory({ period: five }),
      100 * 1024 ** 2,
      { periods: 3, comparison: ComparisonOperator.LESS_THAN_THRESHOLD },
    );
    // The disk grows by itself up to its limit, so this fires only when it is nearly full at the limit.
    this.alarm(
      'DatabaseLowDisk',
      'The database has under 10 percent of its starting disk free: check the disk limit.',
      database.metricFreeStorageSpace({ period: five }),
      config.databaseStorageGb.start * GIB * 0.1,
      { periods: 3, comparison: ComparisonOperator.LESS_THAN_THRESHOLD },
    );
  }

  // The server writes this line when it cannot remove a member's access in Cognito (member-accounts.ts); an admin must do it by hand.
  private cognitoAlarm({ serverLogs }: ApiAlarmsProps) {
    const filter = new MetricFilter(this, 'CognitoStepFailedFilter', {
      logGroup: serverLogs,
      filterPattern: FilterPattern.literal('"Cognito did not"'),
      metricNamespace: 'AlrApi',
      metricName: 'CognitoStepFailed',
      metricValue: '1',
      defaultValue: 0,
    });
    this.alarm(
      'CognitoStepFailed',
      'Cognito did not disable or sign out a removed member: do it by hand in the user pool.',
      filter.metric({ period: Duration.minutes(5), statistic: 'Sum' }),
      1,
      { periods: 1 },
    );
  }

  // The server writes this line when it could not erase a deleted member's files from S3 (account-deletion.service.ts); an admin must remove them by hand.
  private storageAlarm({ serverLogs }: ApiAlarmsProps) {
    const filter = new MetricFilter(this, 'StorageStepFailedFilter', {
      logGroup: serverLogs,
      filterPattern: FilterPattern.literal('"Storage did not delete"'),
      metricNamespace: 'AlrApi',
      metricName: 'StorageStepFailed',
      metricValue: '1',
      defaultValue: 0,
    });
    this.alarm(
      'StorageStepFailed',
      'The files of a deleted member were not erased from the media bucket: the log line lists the keys, remove them by hand.',
      filter.metric({ period: Duration.minutes(5), statistic: 'Sum' }),
      1,
      { periods: 1 },
    );
  }

  // The clean-up ends every good run with this line (backend/src/cleanup/cleanup.rules.ts), so silence means it did not run or stopped halfway.
  private cleanUpAlarm(logGroup: ILogGroup) {
    const filter = new MetricFilter(this, 'CleanUpFinishedFilter', {
      logGroup,
      filterPattern: FilterPattern.literal('"Clean-up finished"'),
      metricNamespace: 'AlrApi',
      metricName: 'CleanUpFinished',
      metricValue: '1',
    });
    this.alarm(
      'CleanUpMissed',
      'The nightly clean-up has not finished for two days: read its log. Removed photos must be deleted within the promised 30 days.',
      filter.metric({ period: Duration.days(1), statistic: 'Sum' }),
      1,
      {
        periods: 2,
        comparison: ComparisonOperator.LESS_THAN_THRESHOLD,
        missing: TreatMissingData.BREACHING,
      },
    );
  }

  private serverAlarms(service: FargateService) {
    const five = Duration.minutes(5);
    // CPU is never below 0, so only five missing minutes in a row can raise this; a number that arrives means a copy runs.
    this.alarm(
      'NoServerRunning',
      'No server copy has reported for 5 minutes: the service has nothing running.',
      service.metricCpuUtilization({ period: Duration.minutes(1) }),
      0,
      {
        periods: 5,
        comparison: ComparisonOperator.LESS_THAN_THRESHOLD,
        missing: TreatMissingData.BREACHING,
      },
    );
    this.alarm(
      'ServerCpuHigh',
      'The server CPU stayed above 85 percent for 15 minutes: the most copies may be too few.',
      service.metricCpuUtilization({ period: five }),
      85,
      { periods: 3 },
    );
    this.alarm(
      'ServerMemoryHigh',
      'The server memory stayed above 85 percent for 15 minutes: raise the memory.',
      service.metricMemoryUtilization({ period: five }),
      85,
      { periods: 3 },
    );
  }

  private gatewayAlarms({ api }: ApiGateway) {
    const five = Duration.minutes(5);
    this.alarm(
      'GatewayServerErrors',
      'API Gateway returned 5 or more server errors (5xx) in 5 minutes: read the server log.',
      api.metricServerError({ period: five, statistic: 'Sum' }),
      5,
      { periods: 1 },
    );
    this.alarm(
      'GatewaySlow',
      'The slowest 5 percent of calls took over 3 seconds for 15 minutes.',
      api.metricLatency({ period: five, statistic: 'p95' }),
      3000,
      { periods: 3 },
    );
  }
}
