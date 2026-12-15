const {
  compareToList,
  countSentences,
  countWords,
  findProblems,
  flatten,
  kindOf,
} = require('./word-rules');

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
  it('counts sentences by . ? or ! at the end', () => {
    expect(countSentences('Saved. You stay signed in.')).toBe(2);
    expect(countSentences('Remove {name}?')).toBe(1);
    expect(countSentences('No stop at the end')).toBe(1);
  });

  it('ignores dots inside numbers and short forms, and a pause (…)', () => {
    expect(countSentences('Won in 1:12.90 over 1.5 miles, e.g. at Meydan.')).toBe(1);
    expect(countSentences('Wait… then go.')).toBe(1);
  });
});

describe('kindOf', () => {
  it('reads titles and notes from the key name', () => {
    for (const name of ['title', 'heading', 'eyebrow'])
      expect(kindOf(`a.${name}`, 'Words.')).toBe('title');
    for (const name of [
      'note',
      'confirmNote',
      'intro',
      'subtitle',
      'faceIdSub',
      'timeUpHint',
      'help',
      'description',
      'footnote',
    ])
      expect(kindOf(`a.${name}`, 'Words.')).toBe('note');
  });

  it('reads a sentence from its last mark, but a pause (…) is not one', () => {
    expect(kindOf('admin.inviteSheet.confirm', 'Send an invite to {email}?')).toBe('explanation');
    expect(kindOf('admin.detail.removeText', 'They are signed out.')).toBe('explanation');
    expect(kindOf('newPost.placeholder', 'Write a caption…')).toBe('label');
  });

  it('reads a button from a key that starts with an action word, and every tab', () => {
    for (const key of [
      'admin.inviteSheet.send',
      'unlock.button',
      'unlock.buttonAndroid',
      'testNotifications.sendAll',
      'welcome.explore',
      'home.seeAll',
      'members.post.viewComments.other',
      'setPassword.new',
      'tabs.home',
    ])
      expect(kindOf(key, 'Go')).toBe('button');
    for (const key of [
      'signIn.email.label',
      'testNotifications.newPost',
      'members.seenBy',
      'members.post.newsAlt',
    ])
      expect(kindOf(key, 'Go')).toBe('label');
  });
});

describe('findProblems', () => {
  it('passes short, plain words', () => {
    const words = {
      a: {
        title: 'Invite a member',
        send: 'Send invite',
        note: 'They get an email with a temporary password that works seven days.',
      },
      b: { error: 'Could not reach us. Check your connection and try again.' },
    };
    expect(problemsOf(words)).toEqual([]);
  });

  it('refuses each kind of text over its limit', () => {
    const words = {
      s: {
        title: 'One two three four five',
        heading: 'Bred to race. Built to win.',
        save: 'Save and sign in',
        label: 'One two three four five six seven',
        twoLines: 'Short label. Second line',
        note: 'One sentence. And a second one.',
        intro: 'This note has thirteen words in it, one more than the limit allows.',
        error:
          'This explanation runs on for far too many words, more than sixteen of them in all here.',
        long: 'One. Two. Three.',
      },
    };
    expect(problemsOf(words)).toEqual([
      's.title: title: 5 words (at most 4)',
      's.heading: title: 6 words (at most 4)',
      's.heading: title: 2 sentences (at most 1)',
      's.save: button: 4 words (at most 3)',
      's.label: label: 7 words (at most 6)',
      's.twoLines: label: 2 sentences (at most 1)',
      's.note: note: 2 sentences (at most 1)',
      's.intro: note: 13 words (at most 12)',
      's.error: explanation: 17 words (at most 16)',
      's.long: explanation: 3 sentences (at most 2)',
    ]);
  });

  it('refuses every filler word, but not the app’s own Unlock', () => {
    const fillers = [
      'Seamless sign in',
      'Effortlessly fast',
      'Elevate your day',
      'Unleash the speed',
      'Welcome to the club',
      'Please note this',
      'Note that it is',
      'Simply tap',
      'Your journey',
      'Embark now',
      'Dive into it',
      'World-class team',
      'Cutting-edge tools',
      'State-of-the-art stables',
      'Next level racing',
      'A game changer',
    ];
    for (const text of fillers)
      expect(problemsOf({ a: { b: text } })).toEqual([expect.stringMatching(/^a\.b: has filler/)]);
    expect(problemsOf({ unlock: { button: 'Unlock' }, w: { b: 'Welcome back' } })).toEqual([]);
  });

  it('refuses exclamation marks, long dashes and emoji, in Arabic too, but not ©', () => {
    expect(problemsOf({ a: { b: 'Saved!' } })).toEqual(['a.b: has an exclamation mark']);
    expect(problemsOf({ a: { b: 'Daily — quietly' } })).toEqual([
      'a.b: has a long dash: use a full stop or a comma',
    ]);
    expect(problemsOf({}, { a: { b: 'تم 🏇' } })).toEqual(['a.b: Arabic has an emoji']);
    expect(problemsOf({ a: { b: '© 2026 Al Leith Racing' } })).toEqual([]);
  });

  it('finds the same words of 4 or more under two keys, whatever the capitals', () => {
    const words = {
      signIn: {
        network: 'Could not reach Al Leith Racing.',
        cancel: 'Cancel',
        back: 'Go back now',
      },
      invite: {
        network: 'could not reach al leith racing.',
        cancel: 'Cancel',
        back: 'Go back now',
      },
      likes: { few: 'Liked by {count} other members', many: 'Liked by {count} other members' },
    };
    expect(problemsOf(words)).toEqual([
      'signIn.network: same words as invite.network',
      'invite.network: same words as signIn.network',
    ]);
  });

  it('lets published facts, share text and photo descriptions be long, but still checks their marks', () => {
    const long =
      'A grey horse and its jockey in blue silks walking back after the race with a groom.';
    const words = {
      wins: { x: { detail: long, venue: 'Abu Dhabi' }, y: { venue: 'Abu Dhabi' } },
      team: { members: { z: { bio: long, role: 'Trainer — UK!' } } },
      home: { imageAlt: long },
      report: { shareText: long },
    };
    expect(problemsOf(words)).toEqual([
      'team.members.z.role: has an exclamation mark',
      'team.members.z.role: has a long dash: use a full stop or a comma',
    ]);
  });

  it('checks the public screens around the facts like any other', () => {
    const long = 'One two three four five six seven eight';
    const other = 'Eight words here that are not the same';
    expect(problemsOf({ winsPage: { glance: long }, team: { featureLine: other } })).toEqual([
      'winsPage.glance: label: 8 words (at most 6)',
      'team.featureLine: label: 8 words (at most 6)',
    ]);
  });
});

describe('compareToList', () => {
  const list = {
    'admin.recordRule': ['explanation: 32 words (at most 16)'],
    'old.key': ['label: 7 words (at most 6)'],
  };
  const at = (key, problem) => ({ key, problem });

  it('lets a listed text stay or get shorter, and asks to remove it once it is fixed or gone', () => {
    expect(
      compareToList([at('admin.recordRule', 'explanation: 20 words (at most 16)')], list),
    ).toEqual({ fresh: [], done: ['old.key'] });
  });

  it('refuses a listed text that gets longer or breaks a new rule, and any new text', () => {
    const worse = at('admin.recordRule', 'explanation: 40 words (at most 16)');
    const newRule = at('admin.recordRule', 'has an exclamation mark');
    const newKey = at('new.key', 'title: 5 words (at most 4)');
    expect(
      compareToList([worse, newRule, newKey, at('old.key', 'label: 7 words (at most 6)')], list),
    ).toEqual({ fresh: [worse, newRule, newKey], done: [] });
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
