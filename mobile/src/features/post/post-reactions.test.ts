import type { Person } from '@/lib/person';

import { addComment, cleanComment, COMMENT_MAX, getPostReactions } from './post-reactions';

const burke: Person = { id: 'u-2', name: 'Karl Burke' };
const khadija: Person = { id: 'u-1', name: 'Khadija' };

describe('post comments', () => {
  it('keeps a comment trimmed and within the limit, and refuses an empty one', () => {
    expect(cleanComment('  Well done  ')).toBe('Well done');
    expect(cleanComment('   ')).toBeUndefined();
    expect(cleanComment('a'.repeat(COMMENT_MAX + 20))).toHaveLength(COMMENT_MAX);
  });

  it('keeps comments for each post, with who wrote them', () => {
    expect(getPostReactions('test-post')).toEqual({ comments: [] });
    expect(addComment('test-post', khadija, ' First ')).toBe(true);
    expect(addComment('test-post', burke, '  ')).toBe(false);
    const comments = getPostReactions('test-post').comments;
    expect(comments.map((comment) => [comment.author, comment.text])).toEqual([[khadija, 'First']]);
    expect(getPostReactions('other-post')).toEqual({ comments: [] });
  });
});
