import type { Construct } from 'constructs';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

// Empty on purpose: the network (private subnets, no NAT Gateway) is added in its own pull request.
export class NetworkStack extends AlrStack {
  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'network', props);
    this.acknowledgeEmpty();
  }
}
