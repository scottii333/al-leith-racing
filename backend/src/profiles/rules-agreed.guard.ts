import {
  applyDecorators,
  ForbiddenException,
  Injectable,
  UseGuards,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { SignedInMember } from '../auth/member.js';
import { COMMUNITY_RULES_VERSION, mustAcceptRules } from './community-rules.js';

// A fixed code the app can recognise, to show the Community rules screen again (decision 0076).
export const RULES_NOT_AGREED = 'community_rules_not_agreed';
export const RULES_NOT_AGREED_MESSAGE = 'Agree to the community rules first';

@Injectable()
export class RulesAgreedGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<{ user?: SignedInMember | null }>();
    // Sign-in already loaded the version, so this costs no query; a missing member or version counts as not agreed.
    const agreed = request.user?.rulesVersion ?? null;
    if (mustAcceptRules(agreed, COMMUNITY_RULES_VERSION))
      throw new ForbiddenException(RULES_NOT_AGREED_MESSAGE, {
        errorCode: RULES_NOT_AGREED,
      });
    return true;
  }
}

// On every address where a member writes text that other members read, for every role (decision 0076).
export const RulesAgreed = () => applyDecorators(UseGuards(RulesAgreedGuard));
