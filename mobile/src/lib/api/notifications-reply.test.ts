import { readServerNotice } from '@/lib/api/notifications';

const UPDATE_ID = '01900000-0000-7000-8000-0000000000a1';

const reply = {
  id: 'n1',
  kind: 'newReply',
  createdAt: '2026-12-19T08:00:00Z',
  readAt: null,
  actor: { id: 'a1', fullName: 'Karl Burke' },
  update: { id: UPDATE_ID, horse: null },
  horse: null,
  win: null,
  raceDay: null,
};

describe('readServerNotice for a reply', () => {
  it('reads a reply, which needs no horse, and drops one with no writer', () => {
    expect(readServerNotice(reply)).toMatchObject({
      kind: 'newReply',
      actorName: 'Karl Burke',
      horseName: undefined,
      updateId: UPDATE_ID,
    });
    expect(readServerNotice({ ...reply, actor: null })).toBeUndefined();
  });
});
