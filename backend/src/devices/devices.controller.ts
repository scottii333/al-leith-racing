import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import {
  registerDeviceSchema,
  unregisterDeviceSchema,
  type RegisterDevice,
  type UnregisterDevice,
} from './devices.schemas.js';
import { DevicesService } from './devices.service.js';
import { Throttle } from '@nestjs/throttler';
import { POSTING_LIMIT } from '../common/rate-limit.js';

// Visitors register their phone too (new wins only), so sign-in is optional here; a wrong pass is still refused.
@Controller('devices')
@Authenticate({ optional: true })
@Can.Anyone()
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  @Throttle(POSTING_LIMIT)
  @Post()
  @HttpCode(204)
  register(
    @CurrentUser() member: Member | null,
    @Body({ schema: registerDeviceSchema }) body: RegisterDevice,
  ) {
    return this.devices.register(member, body);
  }

  // Called when push messages are turned off, and before signing out so the phone stops getting members' news.
  @Throttle(POSTING_LIMIT)
  @Post('unregister')
  @HttpCode(204)
  unregister(
    @CurrentUser() member: Member | null,
    @Body({ schema: unregisterDeviceSchema }) body: UnregisterDevice,
  ) {
    return this.devices.unregister(member, body.pushToken);
  }
}
