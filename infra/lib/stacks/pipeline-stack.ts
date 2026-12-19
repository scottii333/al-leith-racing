import type { Construct } from 'constructs';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

// Empty on purpose: the GitHub sign-in roles (OIDC, no stored keys) are added in their own pull request.
export class PipelineStack extends AlrStack {
  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'pipeline', props);
    this.acknowledgeEmpty();
  }
}
