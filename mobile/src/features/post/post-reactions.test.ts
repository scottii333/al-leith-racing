import type { Person } from '@/lib/person';

import {
  addComment,
  cleanComment,
  COMMENT_MAX,
  getPostReactions,
  hasLiked,
  toggleLike,
  toggleLiker,
} from './post-reactions';

const burke: Person = { kind: 'trainer', key: 'burke' };
const cintra: Person = { kind: 'trainer', key: 'cintra' };
const khadija: Person = { kind: 'member', id: 'u-1', name: 'Khadija' };

describe('post reactions', () => {
  it('likes, then unlikes on a second tap, trainers and members alike', () => {
    expect(toggleLiker([], burke)).toEqual([burke]);
    expect(toggleLiker([cintra, burke], { kind: 'trainer', key: 'burke' })).toEqual([cintra]);
    expect(toggleLiker([burke], khadija)).toEqual([burke, khadija]);
    expect(hasLiked([burke, khadija], { kind: 'member', id: 'u-1' })).toBe(true);
    expect(hasLiked([burke], undefined)).toBe(false);
  });

  it('keeps a comment trimmed and within the limit, and refuses an empty one', () => {
    expect(cleanComment('  Well done  ')).toBe('Well done');
    expect(cleanComment('   ')).toBeUndefined();
    expect(cleanComment('a'.repeat(COMMENT_MAX + 20))).toHaveLength(COMMENT_MAX);
  });

  it('keeps likes and comments for each post, with who wrote them', () => {
    expect(getPostReactions('test-post')).toEqual({ likers: [], comments: [] });
    toggleLike('test-post', khadija);
    expect(getPostReactions('test-post').likers).toEqual([khadija]);
    expect(addComment('test-post', khadija, ' First ')).toBe(true);
    expect(addComment('test-post', burke, '  ')).toBe(false);
    const comments = getPostReactions('test-post').comments;
    expect(comments.map((comment) => [comment.author, comment.text])).toEqual([[khadija, 'First']]);
    expect(getPostReactions('other-post')).toEqual({ likers: [], comments: [] });
  });
});
