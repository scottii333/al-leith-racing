import type { Stack } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { ENVIRONMENT_NAMES } from '../lib/config/environments.js';
import { buildPlace, templateOf } from './helpers.js';

const THROTTLE = {
  development: { rate: 20, burst: 40 },
  preview: { rate: 20, burst: 40 },
  production: { rate: 50, burst: 100 },
};

const apiTemplate = (context: Record<string, unknown>) =>
  Template.fromStack(
    buildPlace('preview', context).app.node.findChild(
      'alr-preview-api',
    ) as Stack,
  );

describe.each(ENVIRONMENT_NAMES)('api gateway of %s', (place) => {
  const template = templateOf(place, 'api');

  it('is one HTTP API that passes every call to the server, with IPv6 as well', () => {
    template.hasResourceProperties('AWS::ApiGatewayV2::Api', {
      ProtocolType: 'HTTP',
      Name: `alr-${place}-api`,
      IpAddressType: 'dualstack',
    });
    template.resourceCountIs('AWS::ApiGatewayV2::Api', 1);
    template.resourceCountIs('AWS::ApiGatewayV2::Integration', 1);
  });

  it('names the open addresses one by one and sends everything else to the catch-all', () => {
    const keys = Object.values(
      template.findResources('AWS::ApiGatewayV2::Route'),
    )
      .map((route) => route.Properties.RouteKey as string)
      .sort();
    expect(keys).toEqual([
      '$default',
      'GET /content',
      'GET /health',
      'GET /ready',
      'POST /devices',
      'POST /devices/unregister',
    ]);
  });

  it('gives each open address its own cap, the database check the lowest', () => {
    const [stage] = Object.values(
      template.findResources('AWS::ApiGatewayV2::Stage'),
    );
    const caps = stage?.Properties.RouteSettings;
    const open = {
      development: { rate: 5, burst: 10 },
      preview: { rate: 5, burst: 10 },
      production: { rate: 20, burst: 40 },
    }[place];
    expect(caps).toEqual({
      'GET /health': { ThrottlingRateLimit: 2, ThrottlingBurstLimit: 4 },
      'GET /ready': { ThrottlingRateLimit: 1, ThrottlingBurstLimit: 2 },
      'GET /content': {
        ThrottlingRateLimit: open.rate,
        ThrottlingBurstLimit: open.burst,
      },
      'POST /devices': {
        ThrottlingRateLimit: open.rate,
        ThrottlingBurstLimit: open.burst,
      },
      'POST /devices/unregister': {
        ThrottlingRateLimit: open.rate,
        ThrottlingBurstLimit: open.burst,
      },
    });
    for (const cap of Object.values(caps) as {
      ThrottlingRateLimit: number;
    }[]) {
      expect(cap.ThrottlingRateLimit).toBeLessThan(THROTTLE[place].rate);
    }
  });

  it('creates the stage only after every named address exists', () => {
    const [stage] = Object.values(
      template.findResources('AWS::ApiGatewayV2::Stage'),
    );
    const depends = JSON.stringify(stage?.DependsOn);
    for (const id of [
      'Health',
      'Ready',
      'Content',
      'Devices',
      'ForgetDevice',
    ]) {
      expect(depends).toContain(id);
    }
  });

  it('reaches the server only through a private connection, found by its private name', () => {
    template.hasResourceProperties('AWS::ApiGatewayV2::Integration', {
      IntegrationType: 'HTTP_PROXY',
      ConnectionType: 'VPC_LINK',
      IntegrationUri: {
        'Fn::GetAtt': [Match.stringLikeRegexp('CloudmapService'), 'Arn'],
      },
    });
    template.resourceCountIs('AWS::ApiGatewayV2::VpcLink', 1);
  });

  it('adds the origin secret header from Secrets Manager, never written out', () => {
    const [integration] = Object.values(
      template.findResources('AWS::ApiGatewayV2::Integration'),
    );
    const header =
      integration?.Properties.RequestParameters[
        'overwrite:header.x-origin-secret'
      ];

    expect(JSON.stringify(header)).toContain('{{resolve:secretsmanager:');
    expect(JSON.stringify(header)).toContain('OriginSecret');
  });

  it('lets only the private connection reach the server, on its port', () => {
    const ingress = Object.values(
      template.findResources('AWS::EC2::SecurityGroupIngress'),
    );
    expect(ingress).toHaveLength(1);
    expect(ingress[0]?.Properties).toMatchObject({
      FromPort: 3000,
      ToPort: 3000,
      IpProtocol: 'tcp',
    });
    expect(ingress[0]?.Properties.CidrIp).toBeUndefined();
    expect(ingress[0]?.Properties.CidrIpv6).toBeUndefined();
    expect(ingress[0]?.Properties.SourceSecurityGroupId).toBeDefined();
  });

  it('gives the private connection no way in and a way out only to the server', () => {
    const groups = Object.values(
      template.findResources('AWS::EC2::SecurityGroup'),
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]?.Properties.SecurityGroupIngress).toBeUndefined();
    const egress = Object.values(
      template.findResources('AWS::EC2::SecurityGroupEgress'),
    );
    expect(egress).toHaveLength(1);
    expect(egress[0]?.Properties).toMatchObject({
      FromPort: 3000,
      ToPort: 3000,
    });
    expect(egress[0]?.Properties.CidrIp).toBeUndefined();
  });

  it('limits the calls per second and writes an access log without headers or bodies', () => {
    template.hasResourceProperties('AWS::ApiGatewayV2::Stage', {
      StageName: '$default',
      AutoDeploy: true,
      DefaultRouteSettings: {
        ThrottlingRateLimit: THROTTLE[place].rate,
        ThrottlingBurstLimit: THROTTLE[place].burst,
      },
      AccessLogSettings: {
        DestinationArn: Match.anyValue(),
        Format: Match.stringLikeRegexp('requestId'),
      },
    });
    const format = JSON.stringify(
      Object.values(template.findResources('AWS::ApiGatewayV2::Stage'))[0]
        ?.Properties.AccessLogSettings.Format,
    );
    expect(format).not.toMatch(/request\.header|authorization|requestBody/i);
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: `/alr/${place}/api-gateway`,
      RetentionInDays: { development: 14, preview: 30, production: 90 }[place],
    });
  });

  it('keeps a used access log in production, but not the empty one of a failed first try', () => {
    const production = place === 'production';

    template.hasResource('AWS::Logs::LogGroup', {
      Properties: { LogGroupName: `/alr/${place}/api-gateway` },
      DeletionPolicy: production ? 'RetainExceptOnCreate' : 'Delete',
      UpdateReplacePolicy: production ? 'Retain' : 'Delete',
    });
  });

  it('has no own address until the owner gives a certificate', () => {
    template.resourceCountIs('AWS::ApiGatewayV2::DomainName', 0);
    template.hasResourceProperties('AWS::ApiGatewayV2::Api', {
      DisableExecuteApiEndpoint: false,
    });
  });
});

describe('api gateway: origin secret rotation round', () => {
  it('changes nothing in the integration unless a round number is given', () => {
    const [integration] = Object.values(
      apiTemplate({}).findResources('AWS::ApiGatewayV2::Integration'),
    );
    expect(integration?.Properties.Description).toBeUndefined();
  });

  it('writes the round into the integration so CloudFormation reads the secret again', () => {
    const [integration] = Object.values(
      apiTemplate({ originSecretRound: '2' }).findResources(
        'AWS::ApiGatewayV2::Integration',
      ),
    );
    expect(integration?.Properties.Description).toBe('origin secret round 2');
    expect(JSON.stringify(integration?.Properties.RequestParameters)).toContain(
      '{{resolve:secretsmanager:',
    );
  });

  it('refuses a round that is not a whole number', () => {
    expect(() => apiTemplate({ originSecretRound: 'x; drop' })).toThrow(
      /whole number/,
    );
  });
});

describe('api gateway: our own address', () => {
  const arn =
    'arn:aws:acm:eu-north-1:123456789012:certificate/11111111-2222-3333-4444-555555555555';
  const template = apiTemplate({ apiCertificateArn: arn });

  it('has no address of our own when it is left out on purpose', () => {
    apiTemplate({ apiCertificateArn: 'none' }).resourceCountIs(
      'AWS::ApiGatewayV2::DomainName',
      0,
    );
  });

  it('serves our own domain with TLS 1.2 and switches the AWS-made address off', () => {
    template.hasResourceProperties('AWS::ApiGatewayV2::DomainName', {
      DomainName: 'api-preview.al-leithracing.com',
      DomainNameConfigurations: [
        Match.objectLike({
          SecurityPolicy: 'TLS_1_2',
          EndpointType: 'REGIONAL',
          IpAddressType: 'dualstack',
        }),
      ],
    });
    template.resourceCountIs('AWS::ApiGatewayV2::ApiMapping', 1);
    expect(Object.keys(template.toJSON().Outputs)).toContain('ApiDomainTarget');
    template.hasResourceProperties('AWS::ApiGatewayV2::Api', {
      DisableExecuteApiEndpoint: true,
    });
  });
});

describe('api gateway: first deploy with no server yet', () => {
  it('is not made until the server exists', () => {
    const template = apiTemplate({ withServer: 'false' });

    template.resourceCountIs('AWS::ApiGatewayV2::Api', 0);
    template.resourceCountIs('AWS::ApiGatewayV2::VpcLink', 0);
    template.resourceCountIs('AWS::EC2::SecurityGroupIngress', 0);
  });
});
