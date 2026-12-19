import type { Construct } from 'constructs';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

// Empty on purpose: the Cognito pool and app client are added in their own pull request.
export class AuthStack extends AlrStack {
  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'auth', props);
    this.acknowledgeEmpty();
  }
}
