import { App } from 'aws-cdk-lib';
import { buildApp } from '../lib/app.js';
import { ENVIRONMENT_NAMES } from '../lib/config/environments.js';
import { loadConfig } from '../lib/config/load-config.js';
import { STANDARD_TAG_KEYS } from '../lib/aspects/standard-tags.js';

const PARTS = ['network', 'data', 'auth', 'media', 'api', 'pipeline'];

// The same switch that cdk.json turns on, so a failed check stops the build in tests too.
function build(name: string) {
  const config = loadConfig({
    context: (key) => ({ env: name, account: '123456789012' })[key],
    env: {},
  });
  const app = new App({
    context: { '@aws-cdk/core:validateAgainstDefaultRules': true },
  });
  return { config, assembly: buildApp(config, app).synth() };
}

describe('buildApp', () => {
  it.each(ENVIRONMENT_NAMES)(
    'builds the six stacks of %s without a check failing',
    (name) => {
      const { assembly } = build(name);

      expect(assembly.stacks.map((stack) => stack.stackName).sort()).toEqual(
        PARTS.map((part) => `alr-${name}-${part}`).sort(),
      );
    },
  );

  it('puts every stack in the account and region of its place', () => {
    const { assembly } = build('preview');

    for (const stack of assembly.stacks) {
      expect(stack.environment).toMatchObject({
        account: '123456789012',
        region: 'me-central-1',
      });
    }
  });

  it('protects every production stack from deletion and no other', () => {
    const protectedStacks = (name: string) =>
      build(name).assembly.stacks.filter(
        (stack) => stack.terminationProtection,
      );

    expect(protectedStacks('production')).toHaveLength(PARTS.length);
    expect(protectedStacks('preview')).toHaveLength(0);
    expect(protectedStacks('development')).toHaveLength(0);
  });

  it('tags every stack with the project, the place and the tool', () => {
    const { assembly } = build('preview');

    for (const stack of assembly.stacks) {
      expect(Object.keys(stack.tags).sort()).toEqual(
        [...STANDARD_TAG_KEYS].sort(),
      );
      expect(stack.tags).toMatchObject({
        Project: 'al-leith-racing',
        Environment: 'preview',
        ManagedBy: 'cdk',
      });
    }
  });
});
