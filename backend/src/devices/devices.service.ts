import { Injectable } from '@nestjs/common';
import type { Member } from '../auth/member.js';
import { DevicesRepository } from './devices.repository.js';
import type { RegisterDevice } from './devices.schemas.js';

@Injectable()
export class DevicesService {
  constructor(private readonly devices: DevicesRepository) {}

  // Signed in, the phone belongs to the member; otherwise to a visitor, who gets only new wins (R10).
  register(member: Member | null, input: RegisterDevice) {
    return this.devices.register(member?.id ?? null, input);
  }

  unregister(member: Member | null, pushToken: string) {
    return this.devices.unregister(member?.id ?? null, pushToken);
  }
}
