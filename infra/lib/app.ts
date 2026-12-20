import { App } from 'aws-cdk-lib';
import { applyStandardTags } from './aspects/standard-tags.js';
import { applySecurityChecks } from './aspects/security-checks.js';
import type { EnvironmentConfig } from './config/load-config.js';
import { ApiStack } from './stacks/api-stack.js';
import { AuthStack } from './stacks/auth-stack.js';
import { DataStack } from './stacks/data-stack.js';
import { MediaStack } from './stacks/media-stack.js';
import { NetworkStack } from './stacks/network-stack.js';
import { PipelineStack } from './stacks/pipeline-stack.js';

// One app builds the stacks of one place; the place comes from the config, never from a file.
export function buildApp(config: EnvironmentConfig, app: App = new App()): App {
  const props = { config };
  const network = new NetworkStack(app, props);
  new DataStack(app, {
    ...props,
    vpc: network.vpc,
    databaseSecurityGroup: network.databaseSecurityGroup,
  });
  new AuthStack(app, props);
  new MediaStack(app, props);
  new ApiStack(app, props);
  new PipelineStack(app, props);

  applyStandardTags(app, config);
  applySecurityChecks(app);
  return app;
}
