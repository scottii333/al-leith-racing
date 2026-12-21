import { getDrizzleToken } from '@nestjs/drizzle';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { setUpApp } from '../../src/app.setup.js';
import { TokenVerifier } from '../../src/auth/token-verifier.js';
import type { Database } from '../../src/database/database.js';
import { MemberAccounts } from '../../src/profiles/member-accounts.js';
import { Translator } from '../../src/translation/translator.js';
import { MediaStorage } from '../../src/updates/media-storage.js';
import { FakeMediaStorage } from './fake-media-storage.js';
import { FakeMemberAccounts } from './fake-member-accounts.js';
import { FakeTranslator } from './fake-translator.js';

// Stands in for Cognito: the pass is the Cognito account id itself. Everything after it
// (loading the member, roles, permissions) is the real code.
// A pass ending in "|old" says the password was typed an hour ago, and "|undated" says nothing about it.
const testVerifier: TokenVerifier = {
  verify: (token: string) => {
    const [cognitoId = '', age] = token.split('|');
    const now = Math.floor(Date.now() / 1000);
    const authTime =
      age === 'old' ? now - 3600 : age === 'undated' ? undefined : now;
    return Promise.resolve({ cognitoId, authTime });
  },
};

export async function createTestApp(
  options: { signIn: boolean } = { signIn: true },
) {
  const accounts = new FakeMemberAccounts();
  const storage = new FakeMediaStorage();
  const translator = new FakeTranslator();
  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MemberAccounts)
    .useValue(accounts)
    .overrideProvider(MediaStorage)
    .useValue(storage)
    .overrideProvider(Translator)
    .useValue(translator);
  if (options.signIn)
    builder.overrideProvider(TokenVerifier).useValue(testVerifier);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  setUpApp(app);
  await app.init();
  return {
    app,
    db: app.get<Database>(getDrizzleToken()),
    accounts,
    storage,
    translator,
  };
}

export const as = (cognitoId: string) => ({
  Authorization: `Bearer ${cognitoId}`,
});

// The same account, with a pass whose password was typed long ago or not dated at all.
export const asLongAgo = (cognitoId: string) => as(`${cognitoId}|old`);
export const asUndated = (cognitoId: string) => as(`${cognitoId}|undated`);
