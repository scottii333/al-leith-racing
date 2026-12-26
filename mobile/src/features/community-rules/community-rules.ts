import type { MessageKey } from '@/i18n';

/**
 * The version of the rules below, sent when the person agrees. It must match
 * `COMMUNITY_RULES_VERSION` on our server: raise both when their meaning changes (decision 0076).
 */
export const COMMUNITY_RULES_VERSION = 1;

/** The six community rules, in the order they are shown and numbered. */
export const COMMUNITY_RULES: readonly MessageKey[] = [
  'communityRules.rule1',
  'communityRules.rule2',
  'communityRules.rule3',
  'communityRules.rule4',
  'communityRules.rule5',
  'communityRules.rule6',
];
