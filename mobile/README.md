# Al Leith Racing — Mobile App

The phone app for Al Leith Racing, built with [Expo](https://expo.dev) and React Native. It lives next to the website (`../client`) and is meant to look and read as the same brand.

> **Status:** the public app (Home, Wins, Team, Search) and the members' area (updates, races, horses, account, admin tools) are built and run on sample data. Sign-in uses Amazon Cognito in the development AWS account, and the app gets its data from our server (`../backend`), which runs on this computer and is not on AWS yet. Screens not yet connected to the server still use sample data ([docs/system-overview.md](./docs/system-overview.md)). What the app does, rule by rule: [docs/spec.md](./docs/spec.md).

## Run it

The app runs as our own development build, not Expo Go ([decision 0011](./docs/decisions/0011-expo-go-until-needed.md)).

```bash
cd mobile
npm install
npm run ios        # first time, and after adding a library with phone-side code: builds and installs the app
npm run start      # every day after that: press i (iPhone) or a (Android)
```

Before calling anything done: `npm run check` (types, code rules, formatting, comment length, short words, tests, and the generated docs).

Install packages with `npx expo install <package>` so versions match this Expo release.

## Read first

- [docs/README.md](./docs/README.md) — plain-language guide: where everything is and what to edit
- [CLAUDE.md](./CLAUDE.md) — the project rules and priorities (security first)
- [AGENTS.md](./AGENTS.md) — general Expo rules
