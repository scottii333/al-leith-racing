const fs = require('node:fs');
const path = require('node:path');

const { buildAppConfig } = require('../app.config');

const PACKAGES = path.join(__dirname, '../node_modules');
const OUR_MODULES = path.join(__dirname, '../modules');

/** What a store build keeps, and what stops working without it. */
const KEPT = {
  'android.permission.ACCESS_NETWORK_STATE': 'photos load again when the internet is back',
  'android.permission.INTERNET': 'our server, photos and videos',
  'android.permission.POST_NOTIFICATIONS': 'notifications, from Android 13',
  'android.permission.RECEIVE_BOOT_COMPLETED': 'work that waits for the internet after a restart',
  'android.permission.USE_BIOMETRIC': 'fingerprint or face unlock',
  'android.permission.USE_FINGERPRINT': 'fingerprint unlock on Android 8.1 and older',
};

/** Turned off in app.json, by the settings of expo-image-picker. */
const OFF_IN_APP_JSON = ['android.permission.CAMERA'];

const blocked = buildAppConfig({ name: 'x', slug: 'x' }, 'production').android.blockedPermissions;

/** The folders with Android settings of their own: the packages we use and our own modules. */
function folders() {
  const packages = fs
    .readdirSync(PACKAGES)
    .flatMap((name) =>
      name.startsWith('@')
        ? fs.readdirSync(path.join(PACKAGES, name)).map((inside) => `${name}/${inside}`)
        : name,
    )
    .map((name) => path.join(PACKAGES, name));
  return [...packages, ...fs.readdirSync(OUR_MODULES).map((name) => path.join(OUR_MODULES, name))];
}

/** Every permission one of them asks for in its own release settings, with its folder's name. */
function askedPermissions() {
  return folders().flatMap((folder) => {
    const name = path.basename(folder);
    const file = path.join(folder, 'android/src/main/AndroidManifest.xml');
    if (!fs.existsSync(file)) return [];
    const xml = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const found = xml.matchAll(/<uses-permission[^>]*?android:name="([^"]+)"/g);
    return [...found].map(([, permission]) => ({ name, permission }));
  });
}

// Libraries downloaded during a build, such as Google's and the icon-number one, are not in
// node_modules, so the full list is read with the command in docs/releasing.md.
it('knows every Android permission a package or our own module asks for: a new one is kept or blocked on purpose', () => {
  const asked = askedPermissions();
  const known = [...Object.keys(KEPT), ...OFF_IN_APP_JSON, ...blocked];
  expect(asked.length).toBeGreaterThan(0);
  expect(asked.filter(({ permission }) => !known.includes(permission))).toEqual([]);
});

it('never blocks a permission the app needs', () => {
  const needed = [
    ...Object.keys(KEPT),
    'android.permission.VIBRATE', // the horse game
    'android.permission.WAKE_LOCK', // sending work and Google's messages
    'android.permission.FOREGROUND_SERVICE', // the same work on Android 11 and older
    'com.google.android.c2dm.permission.RECEIVE', // Google's messages, for push on Android
  ];
  expect(needed.filter((permission) => blocked.includes(permission))).toEqual([]);
});

it('keeps the camera and the microphone off', () => {
  const { plugins } = require('../app.json').expo;
  const [, picker] = plugins.find(([name]) => name === 'expo-image-picker');
  expect(picker).toMatchObject({ cameraPermission: false, microphonePermission: false });
});
