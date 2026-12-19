import { readContent } from '@/lib/content/read-content';
import { answer, facts, ID, trainer, win } from '@/lib/content/test-answer';

describe('readContent', () => {
  it('reads the whole answer', () => {
    const content = readContent(answer);
    expect(content?.trainers).toHaveLength(1);
    expect(content?.horses).toHaveLength(1);
    expect(content?.wins).toHaveLength(1);
    expect(content?.stableFacts).toEqual(facts);
    expect(content?.asOf).toBe(answer.asOf);
  });

  it('leaves out a bad row and keeps the rest', () => {
    const content = readContent({
      ...answer,
      trainers: [trainer, { ...trainer, id: ID(5), country: 'mars' }],
      wins: [win, { ...win, id: ID(6), raceDate: 'x' }],
    });
    expect(content?.trainers).toHaveLength(1);
    expect(content?.wins).toHaveLength(1);
  });

  it('forgets a horse or trainer that is not in the answer, and leaves out a win whose horse is not', () => {
    const content = readContent(answer);
    expect(content?.trainers[0]?.horseIds).toEqual([ID(2)]);
    expect(content?.wins[0]?.trainerIds).toEqual([ID(1)]);
    const lonely = readContent({ ...answer, horses: [] });
    expect(lonely?.wins).toEqual([]);
  });

  it.each([
    ['not an object', 'content'],
    ['null', null],
    ['no trainers list', { ...answer, trainers: undefined }],
    ['trainers that are not a list', { ...answer, trainers: {} }],
    ['no stable numbers', { ...answer, stableFacts: undefined }],
    ['a stable figure that is negative', { ...answer, stableFacts: { ...facts, stables: -1 } }],
    ['a stable date that is not one', { ...answer, stableFacts: { ...facts, asOf: 'soon' } }],
    ['a time that is not one', { ...answer, asOf: 'yesterday' }],
  ])('gives nothing for %s, so the last good answer stays', (_why, data) => {
    expect(readContent(data)).toBeUndefined();
  });

  it('never throws, whatever the answer holds', () => {
    for (const data of [undefined, 1, [], [[]], { trainers: [[], null, 1], wins: 'x' }]) {
      expect(() => readContent(data)).not.toThrow();
    }
  });
});
