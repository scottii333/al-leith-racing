import type { Construct } from 'constructs';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

// Empty on purpose: the server on ECS Fargate behind API Gateway is added in its own pull request.
export class ApiStack extends AlrStack {
  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'api', props);
    this.acknowledgeEmpty();
  }
}
