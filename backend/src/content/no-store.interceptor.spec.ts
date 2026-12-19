import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { NoStoreInterceptor } from './no-store.interceptor.js';

describe('NoStoreInterceptor', () => {
  it('forbids keeping a copy of the answer, before the handler runs', () => {
    const headers: Record<string, string> = {};
    const context = {
      switchToHttp: () => ({
        getResponse: () => ({
          setHeader: (name: string, value: string) => (headers[name] = value),
        }),
      }),
    } as unknown as ExecutionContext;
    const handle = vi.fn();
    const next = { handle } as unknown as CallHandler;
    new NoStoreInterceptor().intercept(context, next);
    expect(headers).toEqual({ 'Cache-Control': 'no-store' });
    expect(handle).toHaveBeenCalledTimes(1);
  });
});
