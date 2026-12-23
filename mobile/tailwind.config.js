const plugin = require('tailwindcss/plugin');

const tokens = require('./src/constants/tokens.json');

// All design values come from tokens.json. Ordinary Tailwind values such as `p-4`
// are switched off on purpose, so anything not in tokens.json simply does not work.
const px = (value) => `${value}px`;
const mapValues = (object, fn) =>
  Object.fromEntries(Object.entries(object).map(([key, value]) => [key, fn(value, key)]));

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  // Light and dark come from the colour variables. This setting also stops the web
  // build from crashing when Expo asks to reset the colour scheme.
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    // No breakpoints: the app is for phones only (decision 0082).
    screens: {},
    // Colours point to variables that switch between light and dark, so no `dark:`
    // classes are needed. The variables are set once in src/app/_layout.tsx.
    colors: {
      transparent: 'transparent',
      ...mapValues(tokens.colors.light, (_, key) => `var(--color-${key})`),
    },
    spacing: { 0: '0px', ...mapValues(tokens.spacing, px) },
    borderRadius: mapValues(tokens.radius, px),
    borderWidth: { DEFAULT: '1px', 0: '0px', 2: '2px' },
    opacity: { 0: '0', 40: '0.4', 70: '0.7', 100: '1' },
    fontSize: mapValues(tokens.typography, ({ size, weight, lineHeight }) => [
      px(size),
      { lineHeight: px(lineHeight), fontWeight: weight },
    ]),
    // Titles use Fraunces, which is bold already. Its sizes still ask for 700, or Android sets Arabic titles thin.
    fontFamily: mapValues(tokens.fonts, (name) => [name]),
    minHeight: {
      control: px(tokens.size.control),
      figure: px(tokens.size.figure),
      search: px(tokens.size.search),
      touch: px(tokens.size.touch),
      row: px(tokens.size.row),
      'row-tall': px(tokens.size.rowTall),
      profile: px(tokens.size.profileCard),
    },
    minWidth: { touch: px(tokens.size.touch) },
    maxWidth: { form: px(tokens.size.form) },
    extend: {},
  },
  plugins: [
    // Fraunces reaches below its line, and Android cuts what leaves the line: the bottom of a "g" was gone.
    plugin(({ addUtilities }) => addUtilities({ '.font-display': { overflow: 'visible' } })),
  ],
};
