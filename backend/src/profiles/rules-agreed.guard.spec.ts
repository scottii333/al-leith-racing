import {
  ForbiddenException,
  RequestMethod,
  type ExecutionContext,
} from '@nestjs/common';
import { GUARDS_METADATA, METHOD_METADATA } from '@nestjs/common/constants.js';
import type { SignedInMember } from '../auth/member.js';
import { HorsesController } from '../horses/horses.controller.js';
import { RaceEntriesController } from '../race-entries/race-entries.controller.js';
import { ReportsController } from '../reports/reports.controller.js';
import { UpdateCommentsController } from '../updates/update-comments.controller.js';
import { UpdatesController } from '../updates/updates.controller.js';
import { COMMUNITY_RULES_VERSION } from './community-rules.js';
import { RulesAgreedGuard } from './rules-agreed.guard.js';

const member = (rulesVersion: number | null): SignedInMember => ({
  id: 'p1',
  fullName: 'Member',
  role: 'owner',
  rulesVersion,
});

const callBy = (user: SignedInMember | null | undefined) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

const check = (user: SignedInMember | null | undefined) => () =>
  new RulesAgreedGuard().canActivate(callBy(user));

describe('RulesAgreedGuard (decision 0076)', () => {
  it('lets a member who agreed to the current rules through', () => {
    expect(check(member(COMMUNITY_RULES_VERSION))()).toBe(true);
  });

  it('refuses a member who never agreed with 403 and the community rules code', () => {
    let error: unknown;
    try {
      check(member(null))();
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ForbiddenException);
    expect((error as ForbiddenException).getResponse()).toEqual({
      statusCode: 403,
      error: 'Forbidden',
      message: 'Agree to the community rules first',
      errorCode: 'community_rules_not_agreed',
    });
  });

  it('refuses a member who agreed only to older rules', () => {
    expect(check(member(COMMUNITY_RULES_VERSION - 1))).toThrow(
      ForbiddenException,
    );
  });

  it('refuses when no member or no version was loaded, so a mistake never opens posting', () => {
    expect(check(undefined)).toThrow(ForbiddenException);
    expect(check(null)).toThrow(ForbiddenException);
    const { rulesVersion: _, ...withoutVersion } = member(1);
    expect(check(withoutVersion as SignedInMember)).toThrow(ForbiddenException);
  });
});

// Writes that never need the rules: taking part (likes, seen, views) and the admin bringing an item back.
// Every other write here saves text that other members read, so it needs the rules.
const ALLOWED_WITHOUT_RULES = new Set([
  'UpdatesController.markSeen',
  'UpdatesController.restore',
  'UpdatesController.like',
  'UpdatesController.recordView',
  'UpdateCommentsController.restore',
  'RaceEntriesController.restore',
]);
const WRITES = [RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH];

function routes(controller: { name: string; prototype: object }) {
  const proto = controller.prototype as Record<string, unknown>;
  return Object.getOwnPropertyNames(proto)
    .filter((name) => name !== 'constructor')
    .map((name) => {
      const handler = proto[name] as object;
      const guards = (Reflect.getMetadata(GUARDS_METADATA, handler) ??
        []) as unknown[];
      return {
        name: `${controller.name}.${name}`,
        method: Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod,
        guarded: guards.includes(RulesAgreedGuard),
      };
    });
}

describe('Which addresses need the community rules (decision 0076)', () => {
  const all = [
    UpdatesController,
    UpdateCommentsController,
    RaceEntriesController,
    HorsesController,
  ].flatMap(routes);

  it('guards every new address that creates or edits a post, comment, race or horse', () => {
    const unguarded = all
      .filter((r) => WRITES.includes(r.method) && !r.guarded)
      .map((r) => r.name)
      .filter((name) => !ALLOWED_WITHOUT_RULES.has(name));
    expect(unguarded).toEqual([]);
  });

  it('guards adding and editing comments, races and horses', () => {
    const guarded = all.filter((r) => r.guarded).map((r) => r.name);
    expect(guarded).toEqual(
      expect.arrayContaining([
        'UpdateCommentsController.create',
        'UpdateCommentsController.edit',
        'RaceEntriesController.create',
        'RaceEntriesController.update',
        'HorsesController.create',
        'HorsesController.update',
      ]),
    );
  });

  it('never guards removing, restoring, reading, likes, seen or reports', () => {
    const open = [
      ...all.filter(
        (r) => !WRITES.includes(r.method) || ALLOWED_WITHOUT_RULES.has(r.name),
      ),
      ...routes(ReportsController),
    ];
    expect(open.length).toBeGreaterThan(15);
    expect(open.filter((r) => r.guarded)).toEqual([]);
  });
});
