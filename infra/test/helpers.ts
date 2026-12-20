import { App, type Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { buildApp } from '../lib/app.js';
import { loadConfig } from '../lib/config/load-config.js';

// Builds one place the way `cdk synth` does (security rules on) and hands back one stack's template.
export function templateOf(place: string, part: string): Template {
  const config = loadConfig({
    context: (key) => ({ env: place, account: '123456789012' })[key],
    env: {},
  });
  const app = new App({
    context: {
      '@aws-cdk/core:validateAgainstDefaultRules': true,
      '@aws-cdk/core:defaultCrossStackReferences': 'strong',
    },
  });
  buildApp(config, app).synth();
  return Template.fromStack(
    app.node.findChild(`alr-${place}-${part}`) as Stack,
  );
}
