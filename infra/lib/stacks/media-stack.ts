import type { Construct } from 'constructs';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

// Empty on purpose: the private S3 bucket for photos and videos is added in its own pull request.
export class MediaStack extends AlrStack {
  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'media', props);
    this.acknowledgeEmpty();
  }
}
