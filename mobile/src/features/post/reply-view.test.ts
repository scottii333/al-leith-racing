import { boxKey, repliesToggleWords, showsReplies, toggleOpened, withOpened } from './reply-view';

describe('repliesToggleWords', () => {
  it('says how many replies there are while shut, with the right plural', () => {
    expect(repliesToggleWords(1, false, 'en')).toEqual({
      key: 'comments.viewReplies.one',
      values: { count: '1' },
    });
    expect(repliesToggleWords(3, false, 'en')).toEqual({
      key: 'comments.viewReplies.other',
      values: { count: '3' },
    });
    expect(repliesToggleWords(2, false, 'ar').key).toBe('comments.viewReplies.two');
    expect(repliesToggleWords(5, false, 'ar').key).toBe('comments.viewReplies.few');
    expect(repliesToggleWords(12, false, 'ar').key).toBe('comments.viewReplies.many');
  });

  it('says hide while open, whatever the count', () => {
    expect(repliesToggleWords(3, true, 'en')).toEqual({
      key: 'comments.hideReplies',
      values: undefined,
    });
  });
});

describe('which replies show', () => {
  it('opens and shuts one comment without touching the others', () => {
    expect(toggleOpened(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleOpened(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('opens a comment once, even when it is already open', () => {
    expect(withOpened(['a'], 'b')).toEqual(['a', 'b']);
    expect(withOpened(['a', 'b'], 'b')).toEqual(['a', 'b']);
  });

  it('shows replies only for an opened comment that has some', () => {
    expect(showsReplies(['a'], 'a', 2)).toBe(true);
    expect(showsReplies(['a'], 'a', 0)).toBe(false);
    expect(showsReplies(['a'], 'b', 2)).toBe(false);
  });
});

describe('boxKey', () => {
  it('is new for each comment changed or answered, so the box starts empty or with its words', () => {
    expect(boxKey()).toBe('new');
    expect(boxKey({ id: 'a' })).toBe('edit-a');
    expect(boxKey(undefined, { id: 'b' })).toBe('reply-b');
    expect(boxKey({ id: 'a' }, { id: 'b' })).toBe('edit-a');
  });
});
