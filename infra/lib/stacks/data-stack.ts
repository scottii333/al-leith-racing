import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import {
  InstanceClass,
  InstanceSize,
  InstanceType,
  SubnetType,
  type ISecurityGroup,
  type IVpc,
} from 'aws-cdk-lib/aws-ec2';

import { Key } from 'aws-cdk-lib/aws-kms';
import { LogGroup, type RetentionDays } from 'aws-cdk-lib/aws-logs';
import {
  Credentials,
  DatabaseSecret,
  DatabaseInstance,
  DatabaseInstanceEngine,
  ParameterGroup,
  PostgresEngineVersion,
  StorageType,
} from 'aws-cdk-lib/aws-rds';
import type { Construct } from 'constructs';
import { suppress } from '../aspects/security-checks.js';
import { DATABASE_PORT } from './network-stack.js';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

export interface DataStackProps extends AlrStackProps {
  vpc: IVpc;
  databaseSecurityGroup: ISecurityGroup;
}

const SIZES = {
  micro: InstanceSize.MICRO,
  small: InstanceSize.SMALL,
  medium: InstanceSize.MEDIUM,
} as const;

/** The three database users (decision 0101). The master is made by RDS; the other two are made by the migrate task. */
export const DATABASE_USERS = {
  master: 'alr_admin',
  owner: 'alr_owner',
  server: 'alr_app',
} as const;

// The PostgreSQL database: private, encrypted, backed up, TLS only. Plan: mobile/docs/decisions/0094-network-and-database-as-code.md.
export class DataStack extends AlrStack {
  readonly database: DatabaseInstance;
  /** Encrypts the database and every database password (the api stack's two user passwords too). */
  readonly key: Key;

  constructor(scope: Construct, props: DataStackProps) {
    super(scope, 'data', props);
    const { config } = this;
    const keep = config.keepDataOnDelete;
    const removal = keep ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;
    // Version 18 without a minor number: AWS picks its current default, and minor updates apply on their own in the maintenance window.
    const engine = DatabaseInstanceEngine.postgres({
      version: PostgresEngineVersion.VER_18,
    });
    const instanceId = `alr-${config.name}-database`;

    const key = (this.key = new Key(this, 'DatabaseKey', {
      description: `Encrypts the ${config.name} database and its password`,
      enableKeyRotation: true,
      removalPolicy: removal,
      pendingWindow: Duration.days(keep ? 30 : 7),
    }));

    // Postgres 15 and later already refuse plain connections; saying so here keeps it true if the default ever changes.
    const parameters = new ParameterGroup(this, 'Parameters', {
      engine,
      description: `Settings of the ${config.name} database`,
      parameters: { 'rds.force_ssl': '1' },
    });

    // Made before the database so the logs keep only as long as the rest of the server logs.
    const logGroup = new LogGroup(this, 'PostgresLogs', {
      logGroupName: `/aws/rds/instance/${instanceId}/postgresql`,
      retention: config.logRetentionDays as RetentionDays,
      removalPolicy: removal,
    });

    this.database = new DatabaseInstance(this, 'Database', {
      instanceIdentifier: instanceId,
      engine,
      parameterGroup: parameters,
      instanceType: InstanceType.of(
        InstanceClass.BURSTABLE4_GRAVITON,
        SIZES[config.databaseSize],
      ),
      databaseName: 'alr',
      // AWS makes the password and keeps it in Secrets Manager; nobody reads or types it.
      credentials: Credentials.fromGeneratedSecret(DATABASE_USERS.master, {
        secretName: `alr/${config.name}/database/master`,
        encryptionKey: key,
        // Letters, digits and - . _ only, so the password can sit inside the server's database address without escaping.
        excludeCharacters: ' %+~`#$&*()|[]{}:;<>?!\'/@"\\^=,',
      }),
      vpc: props.vpc,
      vpcSubnets: { subnetType: SubnetType.PRIVATE_ISOLATED },
      securityGroups: [props.databaseSecurityGroup],
      port: DATABASE_PORT,
      publiclyAccessible: false,
      storageType: StorageType.GP3,
      allocatedStorage: config.databaseStorageGb.start,
      maxAllocatedStorage: config.databaseStorageGb.max,
      storageEncrypted: true,
      storageEncryptionKey: key,
      multiAz: config.databaseMultiZone,
      backupRetention: Duration.days(config.databaseBackupDays),
      // 02:00 to 02:30 in the UAE, quiet hours; maintenance on Sunday after it, never the same time.
      preferredBackupWindow: '22:00-22:30',
      preferredMaintenanceWindow: 'sun:23:00-sun:23:30',
      autoMinorVersionUpgrade: true,
      copyTagsToSnapshot: true,
      deletionProtection: keep,
      deleteAutomatedBackups: !keep,
      removalPolicy: removal,
      enablePerformanceInsights: false,
      cloudwatchLogsExports: ['postgresql', 'upgrade'],
    });
    this.database.node.addDependency(logGroup);
    // The password goes with the database: kept in production, removed with the stack elsewhere.
    (
      this.database.node.findChild('Secret') as DatabaseSecret
    ).applyRemovalPolicy(removal);

    this.excuseSmallPlaces();
  }

  // Each exception sits next to its resource and says why it is safe (infra/CLAUDE.md).
  private excuseSmallPlaces(): void {
    const { config, database } = this;
    suppress(database, {
      id: 'AwsSolutions-RDS11',
      reason:
        'Port 5432 is the one the server and the tests use; the network door lets only the server in, so a changed port adds no protection.',
    });
    if (!config.databaseMultiZone) {
      suppress(database, {
        id: 'AwsSolutions-RDS3',
        reason: `A second copy costs about double. ${config.databaseBackupDays} day(s) of backups bring the data back; the copy is one word in environments.ts (decision 0121).`,
      });
    }
    if (!config.keepDataOnDelete) {
      suppress(database, {
        id: 'AwsSolutions-RDS10',
        reason: `${config.name} holds fake data and is rebuilt from code, so deleting the stack must be able to remove the database.`,
      });
    }
    // The generated password lives in the child named Secret, not in the attached copy that `database.secret` points to.
    suppress(database.node.findChild('Secret'), {
      id: 'AwsSolutions-SMG4',
      reason:
        'Automatic rotation needs a private path to Secrets Manager (about 7 dollars a month per zone); the owner rotates by hand until then.',
    });
  }
}
