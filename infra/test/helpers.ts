import { App, type Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { readFileSync } from 'node:fs';
import { buildApp } from '../lib/app.js';
import type { EnvironmentSettings } from '../lib/config/environments.js';
import { loadConfig } from '../lib/config/load-config.js';

// Tests use the same switches as a real build, so they cannot pass where cdk synth would fail.
const { context } = JSON.parse(
  readFileSync(new URL('../cdk.json', import.meta.url), 'utf8'),
) as { context: Record<string, unknown> };

// What a person must say on every build of the api stack; the tests build a new place that has none of the parts.
export const API_VALUES = {
  serverImage: 'bootstrap',
  apiCertificateArn: 'none',
  alarmEmail: 'none',
  pushApnsApplicationArn: 'none',
};

export function buildPlace(
  place: string,
  contextOverrides: Record<string, unknown> = {},
  settings: Partial<EnvironmentSettings> = {},
) {
  const config = {
    ...loadConfig({
      context: (key) => ({ env: place, account: '123456789012' })[key],
      env: {},
    }),
    ...settings,
  };
  const app = new App({
    context: { ...context, ...API_VALUES, ...contextOverrides },
  });
  buildApp(config, app);
  return { config, app, assembly: app.synth() };
}

function stackOf(place: string, part: string): Stack {
  return buildPlace(place).app.node.findChild(`alr-${place}-${part}`) as Stack;
}

// Builds one place the way `cdk synth` does (security rules on) and hands back one stack's template.
export function templateOf(place: string, part: string): Template {
  return Template.fromStack(stackOf(place, part));
}
