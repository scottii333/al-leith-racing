// A built answer is kept only while its tag is the same and for 30 minutes at most, so the photo links in it (1 hour) always have half their life left.
export const CACHE_LIFE_MS = 30 * 60_000;

type Kept = { tag: string; body: string; at: number };

export class BuiltAnswerCache {
  private kept: Kept | undefined;

  constructor(private readonly now: () => number = Date.now) {}

  get(tag: string): string | undefined {
    const kept = this.kept;
    if (!kept || kept.tag !== tag || this.now() - kept.at >= CACHE_LIFE_MS)
      return undefined;
    return kept.body;
  }

  set(tag: string, body: string): void {
    this.kept = { tag, body, at: this.now() };
  }
}
