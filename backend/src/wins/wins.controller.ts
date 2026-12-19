import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import {
  listWinsSchema,
  winSlugSchema,
  type ListWins,
} from './wins.schemas.js';
import { WinsService } from './wins.service.js';

@Controller('wins')
export class WinsController {
  constructor(private readonly wins: WinsService) {}

  // Wins are public facts (database.md, section 4): visitors read them without signing in.
  @Get()
  @Public()
  list(@Query({ schema: listWinsSchema }) query: ListWins) {
    return this.wins.list(query);
  }

  @Get(':slug')
  @Public()
  findOne(@Param('slug', { schema: winSlugSchema }) slug: string) {
    return this.wins.findBySlug(slug);
  }
}
