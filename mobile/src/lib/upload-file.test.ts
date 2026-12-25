import { File } from 'expo-file-system';

import samples from '@/lib/place/place-samples.json';
import { uploadFile } from '@/lib/upload-file';

jest.mock('expo-file-system', () => ({
  File: jest.fn(),
  FileMode: { ReadWrite: 'rw' },
  UploadType: { BINARY_CONTENT: 0 },
}));

const link = { key: 'k', uploadUrl: 'https://storage.example.com/k', headers: { a: 'b' } };
const PLACE = '+25.1562+055.3012';

/** A file on the phone, holding these bytes; `sent` is what storage would receive, `answers` what it says to each send. */
function onPhone(letters: string, ...answers: number[]) {
  const bytes = Uint8Array.from(letters, (letter) => letter.charCodeAt(0));
  const sent: string[] = [];
  const open = {
    offset: 0,
    size: bytes.length,
    close: jest.fn(),
    readBytesSync: (length: number) => bytes.slice(open.offset, open.offset + length),
    writeBytesSync: (added: Uint8Array) => bytes.set(added, open.offset),
  };
  const upload = jest.fn(async () => {
    sent.push(String.fromCharCode(...bytes));
    return { status: answers[sent.length - 1] ?? 200 };
  });
  jest.mocked(File).mockImplementation(() => ({ open: () => open, upload }) as never);
  return { sent, upload, open };
}

describe('uploadFile', () => {
  const video = atob(samples.mov);

  it('sends the file without the place where it was taken, at the same length', async () => {
    expect(video).toContain(PLACE);
    const { sent, open } = onPhone(video);
    expect(await uploadFile('file:///clip.mov', link)).toBe(true);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toHaveLength(video.length);
    expect(sent[0]).not.toContain(PLACE);
    expect(open.close).toHaveBeenCalledTimes(1);
  });

  it('sends nothing when the file is of a kind it cannot clean', async () => {
    const { upload, open } = onPhone('GIF89a and more');
    expect(await uploadFile('file:///a.gif', link)).toBe(false);
    expect(upload).not.toHaveBeenCalled();
    expect(open.close).toHaveBeenCalledTimes(1);
  });

  it('sends nothing when the file cannot be opened', async () => {
    jest.mocked(File).mockImplementation(() => {
      throw new Error('gone');
    });
    expect(await uploadFile('file:///gone.mov', link)).toBe(false);
  });

  it('sends every header our server signed, or storage refuses the file', async () => {
    const { upload } = onPhone(video);
    const headers = { 'Content-Type': 'video/quicktime', 'If-None-Match': '*' };
    await uploadFile('file:///clip.mov', { ...link, headers });
    expect(upload).toHaveBeenCalledWith(link.uploadUrl, expect.objectContaining({ headers }));
  });

  it('counts a file as sent when storage already has it, because the phone sent it twice', async () => {
    const { sent } = onPhone(video, 412);
    expect(await uploadFile('file:///clip.mov', link)).toBe(true);
    expect(sent).toHaveLength(1);
  });

  it.each([200, 412])(
    'sends the same file to the same link once more when storage asks, and %i then means it arrived',
    async (status) => {
      const { sent, upload } = onPhone(video, 409, status);
      expect(await uploadFile('file:///clip.mov', link)).toBe(true);
      expect(sent).toHaveLength(2);
      expect(sent[1]).toBe(sent[0]);
      expect(upload.mock.calls[1]).toEqual(upload.mock.calls[0]);
    },
  );

  it('stops after the second send when storage still does not take the file', async () => {
    const { sent } = onPhone(video, 409, 409);
    expect(await uploadFile('file:///clip.mov', link)).toBe(false);
    expect(sent).toHaveLength(2);
  });

  it.each([403, 500])('says when storage refused the file with %i', async (status) => {
    const { sent } = onPhone(video, status);
    expect(await uploadFile('file:///clip.mov', link)).toBe(false);
    expect(sent).toHaveLength(1);
  });
});
