import { trainerAfterPhoto } from '@/lib/api/admin-content-trainers-photo';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: jest.fn(), uploadFile: jest.fn() }));

const saved = {
  id: '0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a41',
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  country: 'uk',
  horseIds: [],
  hidden: false,
  version: 5,
};

describe('trainerAfterPhoto', () => {
  it('reads the trainer from a kept photo', () => {
    expect(trainerAfterPhoto({ saved })?.version).toBe(5);
  });

  it('is nothing for a removal, a failure or an answer that is not a trainer', () => {
    expect(trainerAfterPhoto('removed')).toBeUndefined();
    expect(trainerAfterPhoto('upload-failed')).toBeUndefined();
    expect(trainerAfterPhoto({ saved: { id: 'x' } })).toBeUndefined();
  });
});
