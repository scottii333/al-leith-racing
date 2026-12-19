import { Tags } from 'aws-cdk-lib';
import type { IConstruct } from 'constructs';
import type { EnvironmentConfig } from '../config/load-config.js';

export const STANDARD_TAG_KEYS = [
  'Project',
  'Environment',
  'ManagedBy',
] as const;

// Tags let the bill and the console show which place and which project a resource belongs to.
export function applyStandardTags(
  scope: IConstruct,
  config: EnvironmentConfig,
): void {
  const tags = Tags.of(scope);
  tags.add('Project', 'al-leith-racing');
  tags.add('Environment', config.name);
  tags.add('ManagedBy', 'cdk');
}
