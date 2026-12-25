import {
  ForbiddenException,
  RequestMethod,
  type ExecutionContext,
} from '@nestjs/common';
import {
  CONTROLLER_WATERMARK,
  GUARDS_METADATA,
  METHOD_METADATA,
} from '@nestjs/common/constants.js';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { SignedInMember } from '../auth/member.js';
import { COMMUNITY_RULES_VERSION } from './community-rules.js';
import { RulesAgreedGuard } from './rules-agreed.guard.js';

const member = (rulesVersion: number | null): SignedInMember => ({
  id: 'p1',
  fullName: 'Member',
  role: 'owner',
  isReview: false,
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

// Writes where a member adds no text that others read, or that only the system admin uses.
// Every other POST, PUT or PATCH in any controller must carry @RulesAgreed().
const ALLOWED_WITHOUT_RULES = new Set([
  // Taking part: likes, seen, views, notifications read, this phone.
  'UpdatesController.like',
  'UpdatesController.markSeen',
  'UpdatesController.recordView',
  'NotificationsController.markAllRead',
  'NotificationsController.markRead',
  'DevicesController.register',
  'DevicesController.unregister',
  // Agreeing itself, and reporting, which must work before agreeing.
  'ProfilesController.acceptRules',
  'ReportsController.create',
  // The system admin's tools: club facts, accounts, closing reports, bringing items back.
  'RaceDaysController.create',
  'ProfilesController.invite',
  'ProfilesController.inviteAgain',
  'ProfilesController.rename',
  'ReportsController.close',
  'UpdatesController.restore',
  'UpdateCommentsController.restore',
  'RaceEntriesController.restore',
  'HorsesController.restore',
  'HorseWinsController.restore',
  // Figures, not words one member writes for others.
  'StableFactsController.save',
  // The public wins (decision 0092): add, edit, bring back and their two photos, by the system admin only.
  'ContentWinsController.create',
  'ContentWinsController.update',
  'ContentWinsController.restore',
  'ContentWinsController.requestPhotoUpload',
  'ContentWinsController.setPhoto',
  'ContentWinsController.requestNewsPhotoUpload',
  'ContentWinsController.setNewsPhoto',
  // The public team (decision 0092): only the system admin writes it, and members read none of it as theirs.
  'ContentTrainersController.create',
  'ContentTrainersController.edit',
  'ContentTrainersController.reorder',
  'ContentTrainersController.restore',
  'ContentTrainersController.setHorses',
  'ContentTrainersController.requestPhotoUpload',
  'ContentTrainersController.setPhoto',
  // The public horses are the admin's own facts, not words members write to each other.
  'ContentHorsesController.create',
  'ContentHorsesController.update',
  'ContentHorsesController.restore',
]);
const WRITES = [RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH];

type Controller = { name: string; prototype: object };

// Finds every controller file, so a new controller is checked without anyone adding it here.
async function allControllers(): Promise<Controller[]> {
  const src = join(import.meta.dirname, '..');
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(
    (file) => file.endsWith('.controller.ts'),
  );
  const modules = await Promise.all(
    files.map(
      (file) =>
        import(pathToFileURL(join(src, file)).href) as Promise<
          Record<string, unknown>
        >,
    ),
  );
  return modules
    .flatMap((exports) => Object.values(exports))
    .filter(
      (value): value is Controller =>
        typeof value === 'function' &&
        Reflect.getMetadata(CONTROLLER_WATERMARK, value) === true,
    );
}

function routes(controller: Controller) {
  const proto = controller.prototype as Record<string, unknown>;
  return Object.getOwnPropertyNames(proto)
    .filter((name) => name !== 'constructor')
    .map((name) => {
      const handler = proto[name] as object;
      const guards = (Reflect.getMetadata(GUARDS_METADATA, handler) ??
        []) as unknown[];
      return {
        name: `${controller.name}.${name}`,
        method: Reflect.getMetadata(METHOD_METADATA, handler) as
          RequestMethod | undefined,
        guarded: guards.includes(RulesAgreedGuard),
      };
    })
    .filter((route) => route.method !== undefined);
}

describe('Which addresses need the community rules (decision 0076)', () => {
  let all: ReturnType<typeof routes>;

  beforeAll(async () => {
    all = (await allControllers()).flatMap(routes);
  });

  it('finds every controller and its addresses', () => {
    const controllers = new Set(all.map((r) => r.name.split('.')[0]));
    expect(controllers.size).toBeGreaterThanOrEqual(14);
    expect(controllers).toContain('UpdateCommentsController');
  });

  it('guards every POST, PUT and PATCH in every controller, except the short allow list', () => {
    const unguarded = all
      .filter((r) => WRITES.includes(r.method!) && !r.guarded)
      .map((r) => r.name)
      .filter((name) => !ALLOWED_WITHOUT_RULES.has(name));
    expect(unguarded).toEqual([]);
  });

  it('guards adding and editing comments, races, horses, their photos and wins, member photos and updates', () => {
    const guarded = all.filter((r) => r.guarded).map((r) => r.name);
    expect(guarded.sort()).toEqual(
      [
        'UpdatesController.create',
        'UpdatesController.edit',
        'UpdatesController.requestUpload',
        'HorsesController.create',
        'HorsesController.update',
        'HorsesController.requestPhotoUpload',
        'HorsesController.setPhoto',
        'ProfilesController.requestPhotoUpload',
        'ProfilesController.setPhoto',
        'HorseWinsController.create',
        'HorseWinsController.update',
        'RaceEntriesController.create',
        'RaceEntriesController.update',
        'UpdateCommentsController.create',
        'UpdateCommentsController.edit',
      ].sort(),
    );
  });

  it('never guards reading, removing or the allow list, and the list names only real addresses', () => {
    const names = new Set(all.map((r) => r.name));
    expect([...ALLOWED_WITHOUT_RULES].filter((n) => !names.has(n))).toEqual([]);
    const open = all.filter(
      (r) => !WRITES.includes(r.method!) || ALLOWED_WITHOUT_RULES.has(r.name),
    );
    expect(open.filter((r) => r.guarded)).toEqual([]);
  });
});
