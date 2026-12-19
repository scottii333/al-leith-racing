import { ENVIRONMENT_NAMES } from '../lib/config/environments.js';
import { STANDARD_TAG_KEYS } from '../lib/aspects/standard-tags.js';
import { buildPlace } from './helpers.js';

const PARTS = ['network', 'data', 'auth', 'media', 'api', 'pipeline'];

// Stack-level tags are checked here, so the switch that moves tags onto resources is turned off.
function build(name: string) {
  return buildPlace(name, { '@aws-cdk/core:explicitStackTags': false });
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
