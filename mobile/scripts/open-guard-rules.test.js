const { readdirSync, readFileSync } = require('node:fs');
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

describe('a Back, Close or Cancel button', () => {
  it('may not call the router itself, only through backOnce', () => {
    expect(messagesFor('const a = <Row onPress={() => router.back()} />;\n')).toHaveLength(1);
    expect(messagesFor('const a = <Row onPress={backOnce(() => router.back())} />;\n')).toEqual([]);
  });

  it('goes back once wherever the app draws one', () => {
    const src = join(__dirname, '../src');
    // These close a small bar or a question, or open the public pages: no page is left.
    const others = [
      'components/ui/arrow-icons.ts',
      'components/ui/confirm-dialog.tsx',
      'features/post/box-bars.tsx',
      'features/launch/unlock-screen.tsx',
    ];
    const drawn = readdirSync(src, { recursive: true })
      .filter((file) => /\.tsx?$/.test(file) && !others.includes(file))
      .map((file) => [file, readFileSync(join(src, file), 'utf8')])
      .filter(([, code]) => /arrowBack\(\)|icon="close"|onPress=\{.*onCancel/.test(code));
    expect(drawn.length).toBeGreaterThanOrEqual(11);
    for (const [file, code] of drawn)
      expect([file, code.includes('backOnce(')]).toEqual([file, true]);
  });

  it('shares its lock with the main button of a form, which sits where the horse list has Back', () => {
    const header = readFileSync(join(__dirname, '../src/components/ui/sheet-header.tsx'), 'utf8');
    expect(header).toContain('onPress={backOnce(onCancel)}');
    expect(header).toContain('onPress={backOnce(press)}');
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
