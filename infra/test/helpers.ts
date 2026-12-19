import { App, type Stack } from 'aws-cdk-lib';
import { readFileSync } from 'node:fs';
import { buildApp } from '../lib/app.js';
import { loadConfig } from '../lib/config/load-config.js';

// Tests use the same switches as a real build, so they cannot pass where cdk synth would fail.
const { context } = JSON.parse(
  readFileSync(new URL('../cdk.json', import.meta.url), 'utf8'),
) as { context: Record<string, unknown> };

export function buildPlace(
  place: string,
  contextOverrides: Record<string, unknown> = {},
) {
  const config = loadConfig({
    context: (key) => ({ env: place, account: '123456789012' })[key],
    env: {},
  });
  const app = new App({ context: { ...context, ...contextOverrides } });
  buildApp(config, app);
  return { config, app, assembly: app.synth() };
}

export function buildStack(place: string, part: string): Stack {
  return buildPlace(place).app.node.findChild(`alr-${place}-${part}`) as Stack;
}
