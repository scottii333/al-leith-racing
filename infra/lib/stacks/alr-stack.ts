import { Stack, type StackProps } from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import type { EnvironmentConfig } from '../config/load-config.js';

export interface AlrStackProps extends Omit<StackProps, 'env'> {
  config: EnvironmentConfig;
}

// Every stack knows its place (account, region) and refuses deletion where data must be kept.
export class AlrStack extends Stack {
  protected readonly config: EnvironmentConfig;

  constructor(scope: Construct, part: string, props: AlrStackProps) {
    const { config, ...rest } = props;
    super(scope, `alr-${config.name}-${part}`, {
      ...rest,
      env: { account: config.account, region: config.region },
      terminationProtection: config.keepDataOnDelete,
    });
    this.config = config;
  }
}
