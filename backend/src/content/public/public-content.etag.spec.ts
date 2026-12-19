import {
  CONTENT_SCHEMA_VERSION,
  contentTag,
  sameTag,
} from './public-content.etag.js';

describe('The public answer tag', () => {
  it('is a quoted strong tag of 32 hex letters', () => {
    expect(contentTag('2026-12-20 09:14:02.511234+00', 41)).toMatch(
      /^"[0-9a-f]{32}"$/,
    );
  });

  it('changes with the latest update, the row count and the shape version', () => {
    const base = contentTag('2026-12-20 09:14:02.511234+00', 41);
    expect(contentTag('2026-12-20 09:14:02.511235+00', 41)).not.toBe(base);
    expect(contentTag('2026-12-20 09:14:02.511234+00', 42)).not.toBe(base);
    expect(contentTag('2026-12-20 09:14:02.511234+00', 41)).toBe(base);
    expect(CONTENT_SCHEMA_VERSION).toBeGreaterThan(0);
  });

  it('matches one tag, a list of tags, a weak copy and a star', () => {
    const tag = contentTag('x', 1);
    expect(sameTag(tag, tag)).toBe(true);
    expect(sameTag(`"other", ${tag}`, tag)).toBe(true);
    expect(sameTag(`W/${tag}`, tag)).toBe(true);
    expect(sameTag('*', tag)).toBe(true);
  });

  it('does not match a different tag, an empty header or none', () => {
    const tag = contentTag('x', 1);
    expect(sameTag('"other"', tag)).toBe(false);
    expect(sameTag('', tag)).toBe(false);
    expect(sameTag(undefined, tag)).toBe(false);
  });
});
