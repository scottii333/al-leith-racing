import { closeOnly, closeWithPageUnder } from './use-close-page';

const page = (name: string) => ({ key: `${name}-1`, name });
const stack = (...names: string[]) => ({
  key: 'stack-1',
  index: names.length - 1,
  routes: names.map(page),
});

describe('closing a page once its save has ended', () => {
  it('names the page and its stack, so no other page can close', () => {
    expect(closeOnly('edit-update-1', stack('home', 'edit-update'), 'home')).toEqual({
      type: 'GO_BACK',
      source: 'edit-update-1',
      target: 'stack-1',
    });
  });

  it('closes the page even when another one was opened on top of it', () => {
    const state = stack('home', 'new-post', 'horse');
    expect(closeOnly('new-post-1', state, 'home')).toMatchObject({
      type: 'GO_BACK',
      source: 'new-post-1',
    });
  });

  it('puts the parent in its place when it is the only page of its tab', () => {
    const replaced = {
      type: 'REPLACE',
      payload: { name: 'home' },
      source: 'new-post-1',
      target: 'stack-1',
    };
    expect(closeOnly('new-post-1', stack('new-post'), 'home')).toEqual(replaced);
    // Welcome is only the front door, so it does not count as a page to go back to.
    expect(closeOnly('new-post-1', stack('index', 'new-post'), 'home')).toEqual(replaced);
    // Nor does a page above it.
    expect(closeOnly('new-post-1', stack('new-post', 'horse'), 'home')).toEqual(replaced);
  });

  it('does nothing when Back already closed the page', () => {
    expect(closeOnly('edit-update-1', stack('home'), 'home')).toBeUndefined();
    expect(closeOnly('edit-update-1', undefined, 'home')).toBeUndefined();
  });
});

describe('closing a page together with the page under it', () => {
  const pages = { under: 'member', parent: 'admin-members' } as const;
  const close = (state: ReturnType<typeof stack> | undefined) =>
    closeWithPageUnder('delete-1', state, pages);
  const aim = { source: 'delete-1', target: 'stack-1' };

  it('takes both away, back to the page they were opened from', () => {
    expect(close(stack('account', 'admin-members', 'member', 'delete'))).toEqual({
      type: 'POP',
      payload: { count: 2 },
      ...aim,
    });
    expect(close(stack('admin-report', 'member', 'delete'))).toMatchObject({ type: 'POP' });
  });

  it('closes only itself when another page is under it, as after opening a link', () => {
    expect(close(stack('account', 'delete'))).toEqual({ type: 'GO_BACK', ...aim });
  });

  it('puts the list in its place when nothing else is under the two', () => {
    const list = { type: 'REPLACE', payload: { name: 'admin-members' }, ...aim };
    expect(close(stack('member', 'delete'))).toEqual(list);
    expect(close(stack('index', 'member', 'delete'))).toEqual(list);
    expect(close(stack('delete'))).toEqual(list);
  });

  it('does nothing when the page is gone already', () => {
    expect(close(stack('account', 'admin-members'))).toBeUndefined();
    expect(close(undefined)).toBeUndefined();
  });
});
