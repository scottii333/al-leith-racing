import {
  addComment,
  cleanComment,
  COMMENT_MAX,
  toggleLike,
  toggleLiker,
  getPostReactions,
} from './post-reactions';

describe('post reactions', () => {
  it('likes, then unlikes on a second tap', () => {
    expect(toggleLiker([], 'burke')).toEqual(['burke']);
    expect(toggleLiker(['cintra', 'burke'], 'burke')).toEqual(['cintra']);
  });

  it('keeps a comment trimmed and within the limit, and refuses an empty one', () => {
    expect(cleanComment('  Well done  ')).toBe('Well done');
    expect(cleanComment('   ')).toBeUndefined();
    expect(cleanComment('a'.repeat(COMMENT_MAX + 20))).toHaveLength(COMMENT_MAX);
  });

  it('keeps likes and comments for each post', () => {
    expect(getPostReactions('test-post')).toEqual({ likers: [], comments: [] });
    toggleLike('test-post', 'burke');
    expect(getPostReactions('test-post').likers).toEqual(['burke']);
    expect(addComment('test-post', 'burke', ' First ')).toBe(true);
    expect(addComment('test-post', 'burke', '  ')).toBe(false);
    expect(getPostReactions('test-post').comments.map((comment) => comment.text)).toEqual([
      'First',
    ]);
    expect(getPostReactions('other-post')).toEqual({ likers: [], comments: [] });
  });
});
