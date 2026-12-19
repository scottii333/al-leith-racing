import type { Construct } from 'constructs';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

// Empty on purpose: the PostgreSQL database and its backups are added in their own pull request.
export class DataStack extends AlrStack {
  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'data', props);
    this.acknowledgeEmpty();
  }
}
