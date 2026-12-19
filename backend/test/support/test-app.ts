import type { INestApplication } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { setUpApp } from '../../src/app.setup.js';
import { TokenVerifier } from '../../src/auth/token-verifier.js';
import type { Database } from '../../src/database/database.js';
import { MemberAccounts } from '../../src/profiles/member-accounts.js';
import { MediaStorage } from '../../src/updates/media-storage.js';
import { FakeMediaStorage } from './fake-media-storage.js';
import { FakeMemberAccounts } from './fake-member-accounts.js';

// Stands in for Cognito: the pass is the Cognito account id itself. Everything after it
// (loading the member, roles, permissions) is the real code.
const testVerifier: TokenVerifier = {
  verify: (token: string) => Promise.resolve(token),
};

export async function createTestApp(
  options: { signIn: boolean } = { signIn: true },
) {
  const accounts = new FakeMemberAccounts();
  const storage = new FakeMediaStorage();
  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MemberAccounts)
    .useValue(accounts)
    .overrideProvider(MediaStorage)
    .useValue(storage);
  if (options.signIn)
    builder.overrideProvider(TokenVerifier).useValue(testVerifier);
  const moduleRef = await builder.compile();
  const app: INestApplication<App> = moduleRef.createNestApplication({
    logger: false,
  });
  setUpApp(app);
  await app.init();
  return { app, db: app.get<Database>(getDrizzleToken()), accounts, storage };
}

export const as = (cognitoId: string) => ({
  Authorization: `Bearer ${cognitoId}`,
});
