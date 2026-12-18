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
