import { Injectable, NotFoundException } from '@nestjs/common';
import type { Member } from '../../auth/member.js';
import { ContentHorsesRepository } from './content-horses.repository.js';
import {
  isUuid,
  type CreateContentHorse,
  type UpdateContentHorse,
} from './content-horses.schemas.js';

const NOT_FOUND = 'No such horse';

@Injectable()
export class ContentHorsesService {
  constructor(private readonly horses: ContentHorsesRepository) {}

  list() {
    return this.horses.list();
  }

  create(member: Member, input: CreateContentHorse) {
    return this.horses.create(member, input);
  }

  async update(member: Member, id: string, input: UpdateContentHorse) {
    const item = isUuid(id)
      ? await this.horses.update(member, id, input)
      : undefined;
    if (!item) throw new NotFoundException(NOT_FOUND);
    return item;
  }

  async hide(member: Member, id: string) {
    if (!isUuid(id) || !(await this.horses.hide(member, id)))
      throw new NotFoundException(NOT_FOUND);
  }

  async restore(member: Member, id: string) {
    if (!isUuid(id) || !(await this.horses.restore(member, id)))
      throw new NotFoundException(NOT_FOUND);
  }
}
