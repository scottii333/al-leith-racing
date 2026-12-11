import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { trainerSlugSchema } from './trainers.schemas.js';
import { TrainersService } from './trainers.service.js';

// The team is public facts, as on the website's Team page; a trainer's updates and horses stay members only.
@Controller('trainers')
@Public()
export class TrainersController {
  constructor(private readonly trainers: TrainersService) {}

  @Get()
  list() {
    return this.trainers.list();
  }

  @Get(':slug')
  findOne(@Param('slug', { schema: trainerSlugSchema }) slug: string) {
    return this.trainers.findBySlug(slug);
  }
}
