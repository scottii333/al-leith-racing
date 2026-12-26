import ar from '@/messages/ar.json';
import en from '@/messages/en.json';

import choices from '../../../../backend/samples/choices.json';

import { COMMUNITY_RULES, COMMUNITY_RULES_VERSION } from './community-rules';

const words = (catalog: unknown, key: string) =>
  key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], catalog);

describe('the community rules (R23, decision 0076)', () => {
  it('sends the version our server takes today', () => {
    expect(COMMUNITY_RULES_VERSION).toBe(choices.communityRulesVersion);
  });

  it('shows the six approved rules, each once, in order', () => {
    expect(COMMUNITY_RULES).toHaveLength(6);
    expect(new Set(COMMUNITY_RULES).size).toBe(6);
    expect(COMMUNITY_RULES.map((key) => words(en, key))).toEqual([
      "The members' area is for invited members only. Keep what you see here private.",
      'Post and comment only about the stable, its horses and racing.',
      'No tolerance for abusive users, bullying, or abusive, rude, hateful, sexual or violent content.',
      'Nothing false or misleading, and nothing you do not have the right to share.',
      'Report anything that breaks these rules with “Report”. Only the system admin sees reports.',
      "The system admin may remove anything that breaks these rules, and may remove a member's access.",
    ]);
  });

  it.each(['communityRules.title', 'communityRules.note', 'communityRules.agree'])(
    'has %s in English and Arabic',
    (key) => {
      expect(words(en, key)).toEqual(expect.any(String));
      expect(words(ar, key)).toEqual(expect.any(String));
    },
  );

  it('has every rule in Arabic, never the English words', () => {
    for (const key of COMMUNITY_RULES) {
      expect(words(ar, key)).toEqual(expect.any(String));
      expect(words(ar, key)).not.toBe(words(en, key));
    }
  });

  it('says I agree on the button and in the line above it', () => {
    expect(words(en, 'communityRules.agree')).toBe('I agree');
    expect(words(en, 'communityRules.note')).toBe('By tapping I agree, you accept these rules.');
    expect(words(ar, 'communityRules.note')).toContain(words(ar, 'communityRules.agree') as string);
  });
});
