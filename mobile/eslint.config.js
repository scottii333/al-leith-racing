const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// These rules turn the written rules in docs/conventions.md and docs/architecture.md
// into automatic checks.
const RTL_CLASSES = '(^|\\s)-?(ml|mr|pl|pr|left|right)-|(^|\\s)text-(left|right)(\\s|$)';
const ARBITRARY_CLASS = '(^|\\s)[a-z-]+-\\[';
const LETTER_SPACING = '(^|\\s)tracking-';
const HEX_COLOUR = '^#[0-9a-fA-F]{3,8}$';
const OPENS = '/^(push|navigate)$/';
const NAVIGATION_HOOK = '/^(useRouter|useNavigation)$/';

const message = {
  rtl: 'Use start/end classes (ms-, me-, ps-, pe-, start-, end-, text-start) so Arabic mirrors.',
  arbitrary: 'No arbitrary Tailwind values. Add a token to src/constants/tokens.json instead.',
  spacing:
    'Use <Eyebrow> (src/components/ui/eyebrow.tsx) for spaced capitals: letter spacing breaks joined Arabic letters.',
  hex: 'No hex colours in code. Colours live in src/constants/tokens.json.',
  open: 'Open a page with useOpenScreen() (add { navigate: true } for a page already in the app) so a quick double tap opens it once (decision 0078).',
  back: 'Give a Back, Close or Cancel button onPress={backOnce(...)} so a quick double tap goes back once (decision 0078).',
  link: 'Give every <Link> onPress={guardLinkPress} so a quick double tap opens the page once (decision 0078).',
};

const forbiddenSyntax = [
  { selector: `Literal[value=/${RTL_CLASSES}/]`, message: message.rtl },
  { selector: `TemplateElement[value.raw=/${RTL_CLASSES}/]`, message: message.rtl },
  { selector: `Literal[value=/${ARBITRARY_CLASS}/]`, message: message.arbitrary },
  { selector: `TemplateElement[value.raw=/${ARBITRARY_CLASS}/]`, message: message.arbitrary },
  { selector: `Literal[value=/${LETTER_SPACING}/]`, message: message.spacing },
  { selector: `TemplateElement[value.raw=/${LETTER_SPACING}/]`, message: message.spacing },
  { selector: `Literal[value=/${HEX_COLOUR}/]`, message: message.hex },
  // Not `replace`: most of them follow a save or a sign-out, and the tap lock must never drop those.
  {
    selector: `:not(CallExpression:matches([callee.name='expect'], [callee.property.name='mocked'])) > MemberExpression[object.name=/^(router|navigation)$/][property.name=${OPENS}]`,
    message: message.open,
  },
  {
    selector: `MemberExpression[object.callee.name=${NAVIGATION_HOOK}][property.name=${OPENS}]`,
    message: message.open,
  },
  {
    selector: `VariableDeclarator[init.callee.name=${NAVIGATION_HOOK}] > ObjectPattern > Property[key.name=${OPENS}]`,
    message: message.open,
  },
  {
    selector:
      "JSXAttribute[name.name='onPress'] > JSXExpressionContainer > ArrowFunctionExpression MemberExpression[object.name='router'][property.name='back']",
    message: message.back,
  },
  {
    selector:
      "JSXOpeningElement[name.name='Link']:not(:has(JSXAttribute[name.name='onPress'] > JSXExpressionContainer > Identifier[name='guardLinkPress']))",
    message: message.link,
  },
];

const providerSdks = {
  group: [
    'amazon-cognito-identity-js',
    'aws-amplify',
    'aws-amplify/*',
    'firebase',
    'firebase/*',
    'expo-notifications',
    'expo-observe',
    '@tanstack/*',
  ],
  message:
    'Provider SDKs and the data-loading library are only imported inside src/lib, so either can be swapped there.',
};

/** A layer may only use the layers below it: app, features, components and hooks, then lib. */
const importBoundary = (files, forbidden, text, { allowProviders = false } = {}) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [{ group: forbidden, message: text }, ...(allowProviders ? [] : [providerSdks])],
      },
    ],
  },
});

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', '.expo/*', 'nativewind-env.d.ts'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description', minimumDescriptionLength: 10 },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-restricted-syntax': ['error', ...forbiddenSyntax],
    },
  },
  {
    // Components return markup, so they are allowed to be longer than logic.
    files: ['src/**/*.tsx'],
    rules: {
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // A test file groups many small checks together, so a long function there is normal.
    files: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    rules: { 'max-lines-per-function': 'off' },
  },
  importBoundary(
    ['src/lib/**'],
    ['@/components/*', '@/features/*', '@/app/*', '@/hooks/*'],
    'lib is the lowest layer and never imports from higher layers.',
    { allowProviders: true },
  ),
  importBoundary(
    ['src/components/**', 'src/hooks/**'],
    ['@/features/*', '@/app/*'],
    'Shared components and hooks never import from features or app.',
  ),
  importBoundary(['src/features/**'], ['@/app/*'], 'Nothing imports from src/app.'),
  importBoundary(['src/app/**'], ['@/app/*'], 'Screens do not import other screens.'),
]);
