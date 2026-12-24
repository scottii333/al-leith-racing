import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { requireAllowedWords } from '../common/words-allowed.js';
import { checkedMedia, fileInUse } from './media-check.js';
import { MediaStorage } from '../storage/media-storage.js';
import type { EditedFile } from './update-edit-plan.js';
import { UpdateEditsRepository } from './update-edits.repository.js';
import { UpdatePolicy } from './updates.policy.js';
import { UpdatesRepository } from './updates.repository.js';
import type { EditUpdate } from './updates.schemas.js';
import { UpdatesService } from './updates.service.js';

// A trainer changes their own update: its words, feeling, horse and files (decision 0085).
@Injectable()
export class UpdateEditsService {
  constructor(
    private readonly updates: UpdatesService,
    private readonly updatesRepository: UpdatesRepository,
    private readonly edits: UpdateEditsRepository,
    private readonly authorization: AuthorizationService,
    private readonly storage: MediaStorage,
  ) {}

  async edit(member: Member, id: string, input: EditUpdate) {
    const update = await this.updates.findVisible(member, id);
    await this.authorization.authorize(UpdatePolicy, 'edit', member, update);
    requireAllowedWords(input);
    if (
      input.horseId &&
      !(await this.updatesRepository.ownsHorse(member.id, input.horseId))
    )
      throw new BadRequestException('Choose one of your horses');
    const media = await this.files(member, input.media);
    const result = await this.edits
      .edit(member.id, id, { ...input, media })
      .catch((error: unknown) => {
        throw fileInUse(error);
      });
    if (result === 'not-found') throw new NotFoundException('Update not found');
    if (result === 'bad-media')
      throw new BadRequestException(
        'A file is not yours, not in this update or used twice',
      );
    return this.updates.findOne(member, id);
  }

  // New files are checked like a new post; kept files are checked against the update itself in the repository.
  private async files(
    member: Member,
    items: EditUpdate['media'],
  ): Promise<EditedFile[]> {
    const fresh = items.flatMap((item) => ('key' in item ? [item] : []));
    const checked = new Map(
      (await checkedMedia(this.storage, member.id, fresh)).map((file) => [
        file.key,
        file,
      ]),
    );
    return items.map((item) => ('key' in item ? checked.get(item.key)! : item));
  }
}
