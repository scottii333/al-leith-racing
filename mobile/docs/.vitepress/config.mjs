import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';
import { withMermaid } from 'vitepress-plugin-mermaid';

const docsDir = join(dirname(fileURLToPath(import.meta.url)), '..');

// The sidebar is built from the files, so a new doc appears without editing this file.
// Only the order of the first few pages is written here; everything else follows A to Z.
const FIRST = ['spec', 'system-overview', 'architecture', 'data-flow', 'conventions', 'security'];

const titleOf = (file) => readFileSync(file, 'utf8').match(/^#\s+(.+)$/m)?.[1] ?? file;
const rank = (name) => (FIRST.includes(name) ? FIRST.indexOf(name) : FIRST.length);

function pagesIn(folder) {
  const dir = join(docsDir, folder);
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md') && name !== 'README.md')
    .map((name) => name.replace(/\.md$/, ''))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((name) => ({
      text: titleOf(join(dir, `${name}.md`)),
      link: `/${folder ? `${folder}/` : ''}${name}`,
    }));
}

const group = (text, folder) => ({ text, collapsed: false, items: pagesIn(folder) });
const hasPages = (folder) => existsSync(join(docsDir, folder));

export default withMermaid(
  defineConfig({
    title: 'Al Leith Racing — Mobile',
    description: 'How the mobile app is built: architecture, flows, rules and decisions.',
    rewrites: { 'README.md': 'index.md', 'decisions/README.md': 'decisions/index.md' },
    // Links to files outside docs/ (CLAUDE.md, AGENTS.md) only work in the repo, not on the site.
    ignoreDeadLinks: [/\.\.\//],
    // Lets the diagram tool start properly while developing.
    vite: {
      optimizeDeps: { include: ['mermaid', 'fastdom'] },
      // Only this computer can open the docs, always at the same address.
      server: { host: 'localhost', port: 5173, strictPort: true },
    },
    themeConfig: {
      nav: [{ text: 'Home', link: '/' }],
      sidebar: [
        { text: 'Guide', items: [{ text: 'Start here', link: '/' }] },
        group('Pages', ''),
        ...(hasPages('decisions') ? [group('Decisions', 'decisions')] : []),
        ...(hasPages('generated') ? [group('Generated from code', 'generated')] : []),
      ],
      search: { provider: 'local' },
    },
  }),
);
