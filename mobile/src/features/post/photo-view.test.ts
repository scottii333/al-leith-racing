import { PHOTO_SEEN_AFTER_MS, startPhotoTimer } from '@/features/post/photo-view';

jest.mock('@/lib/api/update-views', () => ({ useRecordView: jest.fn() }));

describe('startPhotoTimer', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('records once the photo has stayed for the wait', () => {
    const record = jest.fn();
    startPhotoTimer(record);
    jest.advanceTimersByTime(PHOTO_SEEN_AFTER_MS - 1);
    expect(record).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(record).toHaveBeenCalledTimes(1);
  });

  it('records nothing when the photo leaves the screen first', () => {
    const record = jest.fn();
    const stop = startPhotoTimer(record);
    stop();
    jest.advanceTimersByTime(PHOTO_SEEN_AFTER_MS * 2);
    expect(record).not.toHaveBeenCalled();
  });
});
