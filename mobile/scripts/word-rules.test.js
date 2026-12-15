const { countSentences, countWords, findProblems, flatten, kindOf } = require('./word-rules');

const problemsOf = (english, arabic) =>
  findProblems(english, arabic).map(({ key, problem }) => `${key}: ${problem}`);

describe('countWords', () => {
  it('counts a placeholder as one word and a lone mark as none', () => {
    expect(countWords('Accounts: {count} · A to Z')).toBe(5);
    expect(countWords('  Sign   in ')).toBe(2);
    expect(countWords('')).toBe(0);
  });
});

describe('countSentences', () => {
  it('counts sentences by their ending mark', () => {
    expect(countSentences('Saved. You stay signed in.')).toBe(2);
    expect(countSentences('Remove {name}?')).toBe(1);
    expect(countSentences('No stop at the end')).toBe(1);
  });

  it('ignores dots inside numbers and short forms', () => {
    expect(countSentences('Won in 1:12.90 over 1.5 miles, e.g. at Meydan.')).toBe(1);
  });
});

describe('kindOf', () => {
  it('reads titles and notes from the key, sentences from the last mark, buttons from the key', () => {
    expect(kindOf('admin.inviteSheet.title', 'Invite a member')).toBe('title');
    expect(kindOf('admin.roleSheet.note', 'Starts next time.')).toBe('note');
    expect(kindOf('settings.faceIdSub', 'No need to type your password')).toBe('note');
    expect(kindOf('admin.inviteSheet.confirm', 'Send an invite to {email}?')).toBe('explanation');
    expect(kindOf('signIn.errors.network', 'Could not reach us.')).toBe('explanation');
    expect(kindOf('admin.inviteSheet.send', 'Send invite')).toBe('button');
    expect(kindOf('signIn.email.label', 'Email')).toBe('label');
  });
});

describe('findProblems', () => {
  it('passes short, plain words', () => {
    const words = {
      a: {
        title: 'Invite a member',
        send: 'Send invite',
        note: 'They get an email with a temporary password.',
      },
      b: { error: 'Could not reach us. Check your connection and try again.' },
    };
    expect(problemsOf(words)).toEqual([]);
  });

  it('refuses each kind of text over its limit', () => {
    const words = {
      s: {
        title: 'One two three four five',
        save: 'Save and sign in',
        label: 'One two three four five six seven',
        note: 'One sentence. And a second one.',
        error:
          'This explanation runs on for far too many words, more than sixteen of them in all here.',
        long: 'One. Two. Three.',
      },
    };
    expect(problemsOf(words)).toEqual([
      's.title: title: 5 words (at most 4)',
      's.save: button: 4 words (at most 3)',
      's.label: label: 7 words (at most 6)',
      's.note: note: 2 sentences (at most 1)',
      's.error: explanation: 17 words (at most 16)',
      's.long: explanation: 3 sentences (at most 2)',
    ]);
  });

  it('refuses filler, exclamation marks, long dashes and emoji, in Arabic too', () => {
    expect(problemsOf({ a: { b: 'Welcome to the club' } })).toEqual([
      'a.b: has filler "Welcome to"',
    ]);
    expect(problemsOf({ a: { b: 'Saved!' } })).toEqual(['a.b: has an exclamation mark']);
    expect(problemsOf({ a: { b: 'Daily — quietly' } })).toEqual([
      'a.b: has a long dash: use a full stop or a comma',
    ]);
    expect(problemsOf({}, { a: { b: 'تم 🏇' } })).toEqual(['a.b: Arabic has an emoji']);
  });

  it('finds the same words under two keys, but not plural forms or short labels', () => {
    const words = {
      signIn: { network: 'Could not reach Al Leith Racing.', cancel: 'Cancel' },
      invite: { network: 'Could not reach Al Leith Racing.', cancel: 'Cancel' },
      likes: { few: 'Liked by {count} other members', many: 'Liked by {count} other members' },
    };
    expect(problemsOf(words)).toEqual([
      'signIn.network: same words as invite.network',
      'invite.network: same words as signIn.network',
    ]);
  });

  it('leaves published facts and screen-reader photo descriptions alone', () => {
    const long =
      'A grey horse and its jockey in blue silks walking back after the race with a groom at night.';
    const words = {
      wins: { x: { detail: long } },
      team: { members: { y: { bio: long } } },
      home: { imageAlt: long },
    };
    expect(problemsOf(words)).toEqual([]);
  });
});

describe('flatten', () => {
  it('turns nested words into dotted keys', () => {
    expect(flatten({ a: { b: 'One', c: { d: 'Two' } } })).toEqual([
      ['a.b', 'One'],
      ['a.c.d', 'Two'],
    ]);
  });
});
