import { closeOnly } from './use-close-page';

const stack = { key: 'stack-1', routes: [{ key: 'account' }, { key: 'edit-update' }] };

describe('closing a page once its save has ended', () => {
  it('names the page and its stack, so no other page can close', () => {
    expect(closeOnly('edit-update', stack)).toEqual({
      type: 'GO_BACK',
      source: 'edit-update',
      target: 'stack-1',
    });
  });

  it('does nothing when Back already closed the page', () => {
    expect(closeOnly('edit-update', { ...stack, routes: [{ key: 'account' }] })).toBeUndefined();
    expect(closeOnly('edit-update', undefined)).toBeUndefined();
  });
});
