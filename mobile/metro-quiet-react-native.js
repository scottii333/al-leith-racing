// A copy of "react-native" that hands out a harmless stand-in for ImageBackground. Only
// NativeWind's helper library reads ImageBackground at start-up, and React Native prints
// a warning each time it is read. Nothing in this app uses ImageBackground. See metro.config.js.
const realReactNative = require('react-native');

const quiet = {};
for (const name of Object.keys(realReactNative)) {
  if (name === 'ImageBackground') continue;
  // Read lazily, so nothing is loaded before something asks for it.
  Object.defineProperty(quiet, name, { enumerable: true, get: () => realReactNative[name] });
}
Object.defineProperty(quiet, 'ImageBackground', {
  enumerable: true,
  value: function ImageBackground() {
    return null;
  },
});

module.exports = quiet;
