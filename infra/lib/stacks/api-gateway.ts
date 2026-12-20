import { RemovalPolicy } from 'aws-cdk-lib';
import { AccessLogFormat } from 'aws-cdk-lib/aws-apigateway';
import {
  ApiMapping,
  DomainName,
  HttpApi,
  HttpRoute,
  HttpRouteKey,
  HttpStage,
  IpAddressType,
  LogGroupLogDestination,
  MappingValue,
  ParameterMapping,
  SecurityPolicy,
  VpcLink,
} from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpServiceDiscoveryIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { Certificate } from 'aws-cdk-lib/aws-certificatemanager';
import {
  Port,
  SecurityGroup,
  SubnetType,
  type ISecurityGroup,
  type IVpc,
} from 'aws-cdk-lib/aws-ec2';
import type { FargateService } from 'aws-cdk-lib/aws-ecs';
import { LogGroup, type RetentionDays } from 'aws-cdk-lib/aws-logs';
import type { ISecret } from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';
import { suppress } from '../aspects/security-checks.js';
import type { EnvironmentConfig } from '../config/load-config.js';

export const ORIGIN_SECRET_HEADER = 'x-origin-secret';

export interface ApiGatewayProps {
  config: EnvironmentConfig;
  vpc: IVpc;
  /** The server's door: this construct lets the gateway's private connection in, on the server's port. */
  serverSecurityGroup: ISecurityGroup;
  serverPort: number;
  service: FargateService;
  originSecret: ISecret;
  /** Our own address's certificate (made by the owner in ACM); without it only the AWS-made address answers, for testing. */
  certificateArn?: string;
}

// The front door: API Gateway (HTTP API) passes every call through a private connection to the server and adds the origin secret on the way. Plan: mobile/docs/decisions/0098-server-as-code.md.
export class ApiGateway extends Construct {
  readonly api: HttpApi;
  readonly stage: HttpStage;
  /** Set only when our own address was asked for. */
  domainTarget?: string;

  constructor(scope: Construct, id: string, props: ApiGatewayProps) {
    super(scope, id);
    const { config, vpc, service, certificateArn } = props;
    const removal = config.keepDataOnDelete
      ? RemovalPolicy.RETAIN
      : RemovalPolicy.DESTROY;

    // The connection's own door: nothing comes in, and out only to the server on its port.
    const linkGroup = new SecurityGroup(this, 'VpcLinkSecurityGroup', {
      vpc,
      description: 'API Gateway private connection: out to the server only',
      allowAllOutbound: false,
    });
    linkGroup.connections.allowTo(
      props.serverSecurityGroup,
      Port.tcp(props.serverPort),
      'API Gateway to the server',
    );
    const vpcLink = new VpcLink(this, 'VpcLink', {
      vpcLinkName: `alr-${config.name}-api`,
      vpc,
      subnets: { subnetType: SubnetType.PUBLIC },
      securityGroups: [linkGroup],
    });

    this.api = new HttpApi(this, 'Api', {
      apiName: `alr-${config.name}-api`,
      description: 'The front door of the Al Leith Racing server',
      createDefaultStage: false,
      ipAddressType: IpAddressType.DUAL_STACK,
      // With our own address the AWS-made one is switched off, so there is one way in.
      disableExecuteApiEndpoint: certificateArn !== undefined,
    });

    // The server answers 403 to a call without this header (backend/docs/deploy.md). The value is read by CloudFormation while deploying, never by us.
    const everything = new HttpRoute(this, 'Everything', {
      httpApi: this.api,
      routeKey: HttpRouteKey.DEFAULT,
      integration: new HttpServiceDiscoveryIntegration(
        'Server',
        service.cloudMapService!,
        {
          vpcLink,
          parameterMapping: new ParameterMapping().overwriteHeader(
            ORIGIN_SECRET_HEADER,
            MappingValue.custom(props.originSecret.secretValue.unsafeUnwrap()),
          ),
        },
      ),
    });

    suppress(everything, {
      id: 'AwsSolutions-APIG4',
      reason:
        'The server checks the Cognito pass on every private address itself and leaves the public content open on purpose; a gateway check would block the public pages.',
    });

    const accessLogs = new LogGroup(this, 'AccessLogs', {
      logGroupName: `/alr/${config.name}/api-gateway`,
      retention: config.logRetentionDays as RetentionDays,
      removalPolicy: removal,
    });
    this.stage = new HttpStage(this, 'Stage', {
      httpApi: this.api,
      stageName: '$default',
      autoDeploy: true,
      throttle: {
        rateLimit: config.gatewayThrottle.ratePerSecond,
        burstLimit: config.gatewayThrottle.burst,
      },
      accessLogSettings: {
        destination: new LogGroupLogDestination(accessLogs),
        // No headers, query strings or bodies: they can hold passes and personal data.
        format: AccessLogFormat.custom(
          JSON.stringify({
            requestId: '$context.requestId',
            ip: '$context.identity.sourceIp',
            requestTime: '$context.requestTime',
            method: '$context.httpMethod',
            route: '$context.routeKey',
            status: '$context.status',
            responseLength: '$context.responseLength',
            latencyMs: '$context.responseLatency',
            integrationStatus: '$context.integrationStatus',
            integrationError: '$context.integrationErrorMessage',
          }),
        ),
      },
    });

    if (certificateArn !== undefined) this.addOwnAddress(props, certificateArn);
  }

  // Our own address, never an AWS-made one, so the front door can change without a new app in the stores (decision 0035).
  private addOwnAddress(props: ApiGatewayProps, certificateArn: string) {
    const domain = new DomainName(this, 'Domain', {
      domainName: props.config.apiDomain,
      certificate: Certificate.fromCertificateArn(
        this,
        'Certificate',
        certificateArn,
      ),
      securityPolicy: SecurityPolicy.TLS_1_2,
      ipAddressType: IpAddressType.DUAL_STACK,
    });
    new ApiMapping(this, 'Mapping', {
      api: this.api,
      domainName: domain,
      stage: this.stage,
    });
    // The owner points the DNS name at this value (an alias or CNAME record).
    this.domainTarget = domain.regionalDomainName;
  }
}
