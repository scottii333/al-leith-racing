import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { Member } from '../auth/member.js';
import { PushSender } from '../push-sender/push-sender.js';
import { DevicesRepository } from './devices.repository.js';
import type { RegisterDevice, UnregisterDevice } from './devices.schemas.js';

// Only the hash is stored, so reading the database never gives anyone a phone's key.
const hashOf = (key: string | undefined) =>
  key === undefined
    ? undefined
    : createHash('sha256').update(key).digest('hex');

@Injectable()
export class DevicesService {
  constructor(
    private readonly devices: DevicesRepository,
    private readonly push: PushSender,
  ) {}

  // Signed in, the phone belongs to the member; otherwise to a visitor, who gets only new wins (R10).
  register(member: Member | null, { installKey, ...input }: RegisterDevice) {
    return this.devices.register(member?.id ?? null, input, hashOf(installKey));
  }

  async unregister(member: Member | null, input: UnregisterDevice) {
    const phones = await this.devices.unregister(
      member?.id ?? null,
      input.pushToken,
      hashOf(input.installKey),
    );
    await this.push.forgetAll(phones);
  }
}
