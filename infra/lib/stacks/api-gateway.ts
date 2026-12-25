import { RemovalPolicy } from 'aws-cdk-lib';
import { AccessLogFormat } from 'aws-cdk-lib/aws-apigateway';
import {
  ApiMapping,
  CfnIntegration,
  CfnStage,
  DomainName,
  HttpApi,
  HttpMethod,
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

/** Every address a person can reach without signing in, each with its own small cap (calls a second, then a short burst). The rest of the server needs a sign-in and shares the stage's cap. */
export interface PublicRoute {
  id: string;
  method: HttpMethod;
  path: string;
  rate: (config: EnvironmentConfig) => number;
  burst: (config: EnvironmentConfig) => number;
}
export const PUBLIC_ROUTES: readonly PublicRoute[] = [
  // The deploy asks it once; nothing else needs it from outside.
  {
    id: 'Health',
    method: HttpMethod.GET,
    path: '/health',
    rate: () => 2,
    burst: () => 4,
  },
  // It runs a database query, so it gets the tightest cap.
  {
    id: 'Ready',
    method: HttpMethod.GET,
    path: '/ready',
    rate: () => 1,
    burst: () => 2,
  },
  {
    id: 'Content',
    method: HttpMethod.GET,
    path: '/content',
    rate: (c) => c.gatewayThrottle.publicPerSecond,
    burst: (c) => c.gatewayThrottle.publicBurst,
  },
  {
    id: 'Devices',
    method: HttpMethod.POST,
    path: '/devices',
    rate: (c) => c.gatewayThrottle.publicPerSecond,
    burst: (c) => c.gatewayThrottle.publicBurst,
  },
  {
    id: 'ForgetDevice',
    method: HttpMethod.POST,
    path: '/devices/unregister',
    rate: (c) => c.gatewayThrottle.publicPerSecond,
    burst: (c) => c.gatewayThrottle.publicBurst,
  },
];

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

// The front door: API Gateway (HTTP API) passes every call through a private connection to the server (the open addresses have their own caps) and adds the origin secret on the way. Plan: mobile/docs/decisions/0098-server-as-code.md.
export class ApiGateway extends Construct {
  readonly api: HttpApi;
  readonly stage: HttpStage;
  /** Set only when our own address was asked for. */
  domainTarget?: string;

  constructor(scope: Construct, id: string, props: ApiGatewayProps) {
    super(scope, id);
    const { config, vpc, service, certificateArn } = props;
    // The gateway comes in a later deploy than the rest: if that one fails, its empty log goes too, so the next try can make it again.
    const removal = config.keepDataOnDelete
      ? RemovalPolicy.RETAIN_ON_UPDATE_OR_DELETE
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
    const integration = new HttpServiceDiscoveryIntegration(
      'Server',
      service.cloudMapService!,
      {
        vpcLink,
        parameterMapping: new ParameterMapping().overwriteHeader(
          ORIGIN_SECRET_HEADER,
          MappingValue.custom(props.originSecret.secretValue.unsafeUnwrap()),
        ),
      },
    );
    const everything = new HttpRoute(this, 'Everything', {
      httpApi: this.api,
      routeKey: HttpRouteKey.DEFAULT,
      integration,
    });
    suppress(everything, {
      id: 'AwsSolutions-APIG4',
      reason:
        'The server checks the Cognito pass on every private address itself; a gateway check would block the public pages listed next to it.',
    });
    // The open addresses are named one by one so each can have its own cap; everything else falls to the route above.
    const publicRoutes = PUBLIC_ROUTES.map((open) => {
      const route = new HttpRoute(this, open.id, {
        httpApi: this.api,
        routeKey: HttpRouteKey.with(open.path, open.method),
        integration,
      });
      suppress(route, {
        id: 'AwsSolutions-APIG4',
        reason:
          'This address is open to visitors on purpose (public content, a health answer, or a phone that is not signed in yet); it has its own low cap here and a limit per person in the server.',
      });
      return route;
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

    this.markSecretRound();

    // A cap on one address needs that route to exist first.
    for (const route of publicRoutes) this.stage.node.addDependency(route);
    (this.stage.node.defaultChild as CfnStage).routeSettings =
      Object.fromEntries(
        // CloudFormation's own spelling for this map: the first letter is a capital.
        PUBLIC_ROUTES.map((open) => [
          `${open.method} ${open.path}`,
          {
            ThrottlingRateLimit: open.rate(config),
            ThrottlingBurstLimit: open.burst(config),
          },
        ]),
      );

    if (certificateArn !== undefined) this.addOwnAddress(props, certificateArn);
  }

  // CloudFormation reads the secret again only when the integration changes, so a new round number forces it (rotation steps: infra/README.md).
  private markSecretRound() {
    const round = this.node.tryGetContext('originSecretRound') as
      string | undefined;
    if (round === undefined) return;
    if (!/^[0-9]{1,6}$/.test(round)) {
      throw new Error(
        'originSecretRound must be a whole number, for example 2',
      );
    }
    const integration = this.node
      .findAll()
      .find(
        (child): child is CfnIntegration => child instanceof CfnIntegration,
      );
    integration!.description = `origin secret round ${round}`;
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
