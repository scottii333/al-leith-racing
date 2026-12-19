import { Injectable } from '@nestjs/common';
import { toPage } from '../common/paging.js';
import { shownDetails } from './audit.details.js';
import { AuditRepository } from './audit.repository.js';
import type { AuditPage } from './audit.schemas.js';

@Injectable()
export class AuditService {
  constructor(private readonly audit: AuditRepository) {}

  async list(page: AuditPage) {
    const [rows, count] = await Promise.all([
      this.audit.list(page),
      this.audit.total(page),
    ]);
    const { items, next } = toPage(rows, page.limit, (last) => String(last.id));
    return {
      items: items.map(
        ({
          actorId,
          actorName,
          targetName,
          targetEmail,
          details,
          ...entry
        }) => ({
          ...entry,
          details: shownDetails(details),
          actor: { id: actorId, fullName: actorName },
          target:
            targetName === null || targetEmail === null
              ? null
              : {
                  id: entry.targetId,
                  fullName: targetName,
                  email: targetEmail,
                },
        }),
      ),
      next,
      count,
    };
  }
}
