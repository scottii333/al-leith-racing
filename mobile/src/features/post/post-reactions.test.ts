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

const burke: Person = { id: 'u-2', name: 'Karl Burke' };
const cintra: Person = { id: 'u-3', name: 'Antonio Cintra' };
const khadija: Person = { id: 'u-1', name: 'Khadija' };

describe('post reactions', () => {
  it('likes, then unlikes on a second tap', () => {
    expect(toggleLiker([], burke)).toEqual([burke]);
    expect(toggleLiker([cintra, burke], { id: 'u-2' })).toEqual([cintra]);
    expect(toggleLiker([burke], khadija)).toEqual([burke, khadija]);
    expect(hasLiked([burke, khadija], { id: 'u-1' })).toBe(true);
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
