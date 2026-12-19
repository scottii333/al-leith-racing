import { Match } from 'aws-cdk-lib/assertions';
import { ENVIRONMENT_NAMES } from '../lib/config/environments.js';
import { templateOf } from './helpers.js';

describe.each(ENVIRONMENT_NAMES)('network stack of %s', (place) => {
  const template = templateOf(place, 'network');

  it('has no NAT Gateway (it costs money all day)', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
    template.resourceCountIs('AWS::EC2::EIP', 0);
  });

  it('has two public and two isolated subnets in two zones', () => {
    template.resourceCountIs('AWS::EC2::Subnet', 4);
    template.resourcePropertiesCountIs(
      'AWS::EC2::Subnet',
      { MapPublicIpOnLaunch: true },
      2,
    );
  });

  it('gives the isolated subnets no route to the internet', () => {
    const routes = template.findResources('AWS::EC2::Route');
    expect(Object.keys(routes)).toHaveLength(2);
    for (const route of Object.values(routes)) {
      expect(route.Properties.GatewayId).toBeDefined();
    }
    const tables = Object.keys(template.findResources('AWS::EC2::RouteTable'));
    expect(tables).toHaveLength(4);
  });

  it('reaches S3 through the free gateway endpoint', () => {
    template.hasResourceProperties('AWS::EC2::VPCEndpoint', {
      VpcEndpointType: 'Gateway',
      ServiceName: Match.objectLike({
        'Fn::Join': Match.arrayWith([Match.arrayWith(['.s3'])]),
      }),
    });
    template.resourceCountIs('AWS::EC2::VPCEndpoint', 1);
  });

  it('logs refused traffic', () => {
    template.hasResourceProperties('AWS::EC2::FlowLog', {
      TrafficType: 'REJECT',
    });
  });

  it('lets only the API server reach the database, on port 5432', () => {
    const ingress = Object.values(
      template.findResources('AWS::EC2::SecurityGroupIngress'),
    );
    expect(ingress).toHaveLength(1);
    expect(ingress[0]?.Properties).toMatchObject({
      FromPort: 5432,
      ToPort: 5432,
      IpProtocol: 'tcp',
    });
    expect(ingress[0]?.Properties.CidrIp).toBeUndefined();
    expect(ingress[0]?.Properties.SourceSecurityGroupId).toBeDefined();
  });

  it('opens nothing to the world inbound and little outbound', () => {
    const groups = Object.values(
      template.findResources('AWS::EC2::SecurityGroup'),
    );
    for (const group of groups) {
      expect(group.Properties.SecurityGroupIngress).toBeUndefined();
    }
    const outbound = groups.flatMap(
      (group) => group.Properties.SecurityGroupEgress ?? [],
    );
    const open = outbound.filter((rule) => rule.CidrIp === '0.0.0.0/0');
    expect(open).toHaveLength(1);
    expect(open[0]).toMatchObject({ FromPort: 443, ToPort: 443 });
  });
});
