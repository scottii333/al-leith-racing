import { Fn, RemovalPolicy } from 'aws-cdk-lib';
import {
  FlowLog,
  FlowLogTrafficType,
  FlowLogDestination,
  FlowLogResourceType,
  GatewayVpcEndpointAwsService,
  IpAddresses,
  Peer,
  Port,
  SecurityGroup,
  SubnetType,
  Vpc,
} from 'aws-cdk-lib/aws-ec2';
import { LogGroup, type RetentionDays } from 'aws-cdk-lib/aws-logs';
import type { Construct } from 'constructs';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

export const DATABASE_PORT = 5432;

// The private network every other stack lives in. There is no NAT Gateway (about 33 USD a month each, decision 0035).
export class NetworkStack extends AlrStack {
  readonly vpc: Vpc;
  /** The server's door. The api stack later lets only API Gateway's VPC link in. */
  readonly apiSecurityGroup: SecurityGroup;
  /** The database's door: only the server may knock, on the database port. */
  readonly databaseSecurityGroup: SecurityGroup;

  // CloudFormation picks the zone names while deploying, so building needs no AWS login and no zone name is written here.
  override get availabilityZones(): string[] {
    const zones = Fn.getAzs(this.region);
    return [Fn.select(0, zones), Fn.select(1, zones)];
  }

  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'network', props);

    // Two zones so Multi-AZ has somewhere to go. Database subnets have no route to the internet at all.
    this.vpc = new Vpc(this, 'Vpc', {
      ipAddresses: IpAddresses.cidr('10.20.0.0/16'),
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        { name: 'public', subnetType: SubnetType.PUBLIC, cidrMask: 24 },
        {
          name: 'database',
          subnetType: SubnetType.PRIVATE_ISOLATED,
          cidrMask: 24,
        },
      ],
      // Free, and keeps S3 traffic off the internet.
      gatewayEndpoints: {
        S3: { service: GatewayVpcEndpointAwsService.S3 },
      },
    });

    // Only refused traffic is logged: it shows probing and costs cents.
    const flowLogGroup = new LogGroup(this, 'FlowLogs', {
      retention: this.config.logRetentionDays as RetentionDays,
      removalPolicy: this.config.keepDataOnDelete
        ? RemovalPolicy.RETAIN
        : RemovalPolicy.DESTROY,
    });
    new FlowLog(this, 'FlowLog', {
      resourceType: FlowLogResourceType.fromVpc(this.vpc),
      trafficType: FlowLogTrafficType.REJECT,
      destination: FlowLogDestination.toCloudWatchLogs(flowLogGroup),
    });

    // Nothing may leave unless listed: without NAT the server reaches AWS services over HTTPS, and the database.
    this.apiSecurityGroup = new SecurityGroup(this, 'ApiSecurityGroup', {
      vpc: this.vpc,
      description: 'The API server: out to the database and to HTTPS only',
      allowAllOutbound: false,
    });
    this.apiSecurityGroup.addEgressRule(
      Peer.anyIpv4(),
      Port.tcp(443),
      'AWS services (Cognito, S3, parameter store) over HTTPS',
    );

    // The database never starts a connection, so it gets no outbound rule.
    this.databaseSecurityGroup = new SecurityGroup(
      this,
      'DatabaseSecurityGroup',
      {
        vpc: this.vpc,
        description: 'The database: the API server only, on the database port',
        allowAllOutbound: false,
      },
    );
    this.apiSecurityGroup.connections.allowTo(
      this.databaseSecurityGroup,
      Port.tcp(DATABASE_PORT),
      'API server to the database',
    );
  }
}
