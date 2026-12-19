import { Controller, Get, Headers, Res } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { PublicContentService } from './public-content.service.js';

// Anyone may ask, so a visitor cannot ask more than once a second on average (the global 120 a minute still applies).
const PUBLIC_CONTENT_LIMIT = { default: { limit: 60, ttl: 60_000 } };

// The slice of Express's answer this address uses; the answer is sent by hand to send 304 with no body.
type Reply = {
  status(code: number): Reply;
  set(headers: Record<string, string>): Reply;
  send(body?: string): void;
};

// Every other address is no-store or private; only this one may be kept by shared caches, since it never depends on who asks.
const CACHE_CONTROL = 'public, max-age=60, stale-while-revalidate=300';

@Controller('content')
export class PublicContentController {
  constructor(private readonly content: PublicContentService) {}

  @Get()
  @Public()
  @Throttle(PUBLIC_CONTENT_LIMIT)
  async read(
    @Headers('if-none-match') ifNoneMatch: string | undefined,
    @Res() res: Reply,
  ) {
    // A refusal must never be kept by a shared cache; a good answer replaces this below.
    res.set({ 'Cache-Control': 'no-store' });
    const reply = await this.content.read(ifNoneMatch);
    res.set({ 'Cache-Control': CACHE_CONTROL, ETag: reply.tag });
    if (reply.unchanged) return res.status(304).send();
    res
      .status(200)
      .set({ 'Content-Type': 'application/json; charset=utf-8' })
      .send(reply.body);
  }
}
