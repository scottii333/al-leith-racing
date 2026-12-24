const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Linter } = require('eslint');
const config = require('../eslint.config.js');

// The tap lock only keeps its promise while nobody can open a page around it (decision 0078).
const linter = new Linter({ configType: 'flat' });

function messagesFor(code) {
  return linter
    .verify(code, config, { filename: 'src/features/probe.tsx' })
    .filter((m) => m.ruleId === 'no-restricted-syntax')
    .map((m) => m.message);
}

describe('the rules that keep a page opening once', () => {
  it('refuses router.push and router.navigate, and tells how to do it instead', () => {
    const found = messagesFor("router.push('/a');\nrouter.navigate('/b');\n");
    expect(found).toHaveLength(2);
    expect(found[0]).toContain('useOpenScreen');
  });

  it('refuses the other ways to reach the same two', () => {
    const ways = [
      "navigation.navigate('(races)');",
      "useRouter().push('/a');",
      'const { push } = useRouter();',
      'const { navigate: go } = useNavigation();',
      'const a = <Row onOpen={router.push} />;',
    ];
    for (const way of ways) expect([way, messagesFor(`${way}\n`).length]).toEqual([way, 1]);
  });

  it('leaves alone what opens no page: a list, going back, and a test that looks at push', () => {
    const code = [
      'rows.push(1);',
      'router.back();',
      'const { back } = useRouter();',
      'expect(router.push).toHaveBeenCalled();',
      'jest.mocked(router.push).mockClear();',
      '',
    ].join('\n');
    expect(messagesFor(code)).toEqual([]);
  });

  it('refuses a Link with no guard, or with another onPress', () => {
    expect(messagesFor('const a = <Link href="/a" asChild><View /></Link>;\n')).toHaveLength(1);
    expect(
      messagesFor('const a = <Link href="/a" onPress={() => {}} asChild><View /></Link>;\n'),
    ).toHaveLength(1);
  });

  it('lets the guarded way through', () => {
    const code = [
      'const a = <Link href="/a" onPress={guardLinkPress} asChild><View /></Link>;',
      "openScreen('/b');",
      '',
    ].join('\n');
    expect(messagesFor(code)).toEqual([]);
  });
});

// Jest cannot open these pages, and the lint rules leave `replace` alone, so their source is checked.
describe('the links that swap one sign-in page for another', () => {
  const page = (name) => readFileSync(join(__dirname, `../src/app/${name}.tsx`), 'utf8');

  it('open the other page once', () => {
    expect(page('sign-in')).toMatch(
      /onForgot=\{\(email\) => \{\s+if \(!claimAppOpen\(\)\) return;/,
    );
    expect(page('forgot-password')).toMatch(/onBack=\{\(\) => claimAppOpen\(\) && /);
    expect(page('set-password')).toMatch(/onSignInAgain=\{\(\) => claimAppOpen\(\) && /);
  });
});
