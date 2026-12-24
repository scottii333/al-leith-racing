// Draws the screen map and the layer map from the code, so they cannot be out of date.
// Run `npm run docs:generate` to refresh them; `npm run docs:check` fails if they are old.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');
const outFile = join(root, 'docs/generated/app-map.md');
const CODE = /\.(ts|tsx)$/;

function listCode(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listCode(path);
    return CODE.test(entry.name) ? [path] : [];
  });
}

const files = listCode(srcDir).sort();
const rel = (file) => relative(srcDir, file);
const read = (file) => readFileSync(file, 'utf8');

/** Finds the file an import points to, or nothing if it is outside `src` (a package, a server sample). */
function resolveImport(from, spec) {
  const base = spec.startsWith('@/') ? join(srcDir, spec.slice(2)) : join(dirname(from), spec);
  if (!spec.startsWith('@/') && !spec.startsWith('.')) return null;
  if (!base.startsWith(srcDir)) return null;
  const candidates = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => base + end);
  return (
    candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null
  );
}

function importsOf(file) {
  const specs = [...read(file).matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
  return specs.map((spec) => resolveImport(file, spec)).filter(Boolean);
}

/** A screen is every file in src/app except frames (layouts) and special files. */
function addressOf(file) {
  const parts = rel(file)
    .replace(CODE, '')
    .split('/')
    .slice(1)
    .filter((part) => !/^\(.*\)$/.test(part));
  if (parts.at(-1) === 'index') parts.pop();
  return '/' + parts.join('/');
}

const screens = files
  .filter((file) => rel(file).startsWith('app/') && !/\/(_layout|\+[^/]+)\.tsx?$/.test(file))
  .map((file) => ({ file, address: addressOf(file) }));

const matchesAddress = (target, address) =>
  new RegExp('^' + address.replace(/\[[^\]]+\]/g, '[^/]+') + '$').test(target);

/** All files a screen uses, directly or indirectly. */
function closure(start) {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    for (const next of importsOf(queue.pop())) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return [...seen];
}

const NAVIGATION = [
  /href=["']([^"']+)["']/g,
  /href=\{\s*["'`]([^"'`]+)["'`]/g,
  /router\.(?:push|replace|navigate|dismissTo)\(\s*["'`]([^"'`]+)["'`]/g,
  /openScreen\(\s*["'`]([^"'`]+)["'`]/g,
];

function targetsOf(file) {
  return NAVIGATION.flatMap((pattern) => [...read(file).matchAll(pattern)].map((m) => m[1]));
}

function opensFrom(screen) {
  const targets = closure(screen.file)
    .flatMap(targetsOf)
    .map((target) => target.split('?')[0]);
  const found = screens.filter(
    (other) => other !== screen && targets.some((target) => matchesAddress(target, other.address)),
  );
  return found.map((other) => other.address);
}

/** Which layer a file belongs to: features and components per folder, others by top folder. */
function layerOf(file) {
  const [top, second] = rel(file).split('/');
  return top === 'features' || top === 'components' ? `${top}/${second}` : top;
}

function layerEdges() {
  const edges = new Set();
  for (const file of files) {
    for (const imported of importsOf(file)) {
      if (layerOf(file) !== layerOf(imported))
        edges.add(`${layerOf(file)} --> ${layerOf(imported)}`);
    }
  }
  return [...edges].sort();
}

const id = (text) => 'n' + text.replace(/[^a-zA-Z0-9]/g, '_');
const node = (text) => `${id(text)}["${text}"]`;

function screenSection() {
  const rows = screens.map((screen) => ({ ...screen, opens: opensFrom(screen) }));
  const table = rows.map(
    (row) =>
      `| \`${row.address}\` | \`src/${rel(row.file)}\` | ${row.opens.map((a) => `\`${a}\``).join(', ') || '—'} |`,
  );
  const lines = rows.flatMap((row) => [
    `  ${node(row.address)}`,
    ...row.opens.map((target) => `  ${id(row.address)} --> ${id(target)}`),
  ]);
  return [
    '## Screens and where the user can go',
    '',
    'An arrow means the screen has a link or navigation call to the other screen.',
    '',
    '```mermaid',
    'flowchart LR',
    ...lines,
    '```',
    '',
    '| Address | File | Opens |',
    '|---|---|---|',
    ...table,
  ];
}

function layerSection() {
  const edges = layerEdges().map((edge) => {
    const [from, to] = edge.split(' --> ');
    return `  ${node(from)} --> ${node(to)}`;
  });
  return [
    '## Which code uses which (layers)',
    '',
    'An arrow means "imports from". Arrows must only point down: app, features, components and hooks, then lib.',
    '',
    '```mermaid',
    'flowchart TD',
    ...edges,
    '```',
  ];
}

const document = [
  '# App map (generated)',
  '',
  '> Generated from the code by `npm run docs:generate`. Do not edit by hand. `npm run check` fails when this file is out of date.',
  '',
  ...screenSection(),
  '',
  ...layerSection(),
  '',
].join('\n');

if (process.argv.includes('--check')) {
  const current = existsSync(outFile) ? read(outFile) : '';
  if (current !== document) {
    console.error('docs/generated/app-map.md is out of date. Run: npm run docs:generate');
    process.exit(1);
  }
} else {
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, document);
}
