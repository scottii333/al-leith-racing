import { likeLine } from './like-line';

const khadija = { id: 'u-1', name: 'Khadija', role: 'owner' } as const;

describe('likeLine', () => {
  it('names the person and counts the others when they like the post', () => {
    expect(likeLine({ count: 3, mine: true }, khadija)).toEqual({
      kind: 'mine',
      me: khadija,
      others: 2,
    });
    expect(likeLine({ count: 1, mine: true }, khadija)).toEqual({
      kind: 'mine',
      me: khadija,
      others: 0,
    });
  });

  it('only counts when the person does not like it', () => {
    expect(likeLine({ count: 3, mine: false }, khadija)).toEqual({ kind: 'count', count: 3 });
  });

  it('is nothing while nobody likes it', () => {
    expect(likeLine({ count: 0, mine: false }, khadija)).toBeUndefined();
  });

  it('never names anyone, or counts the like twice, when nobody is signed in', () => {
    expect(likeLine({ count: 2, mine: true }, undefined)).toEqual({ kind: 'count', count: 1 });
    expect(likeLine({ count: 1, mine: true }, undefined)).toBeUndefined();
  });
});
