import {
  Controller,
  Get,
  NotFoundException,
  type INestApplication,
} from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { UnexpectedErrorFilter } from './unexpected-error.filter.js';
import { UnknownAddressFilter } from './unknown-address.filter.js';

@Controller()
class HorseController {
  @Get('horse')
  horse() {
    throw new NotFoundException('Horse not found');
  }
}

describe('UnknownAddressFilter', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HorseController],
      // The same two filters in the same order as the real server (src/app.module.ts).
      providers: [
        { provide: APP_FILTER, useClass: UnexpectedErrorFilter },
        { provide: APP_FILTER, useClass: UnknownAddressFilter },
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });
  afterAll(() => app.close());

  it.each(['get', 'post', 'delete'] as const)(
    'answers an unknown address (%s) without repeating it',
    async (method) => {
      const res = await request(app.getHttpServer())
        [method]('/some/Typed%20Name?email=a@b.example')
        .expect(404);
      expect(res.body).toEqual({ statusCode: 404, message: 'Not Found' });
    },
  );

  it('keeps the words of our own "not found" answers', async () => {
    const res = await request(app.getHttpServer()).get('/horse').expect(404);
    expect(res.body.message).toBe('Horse not found');
  });
});
