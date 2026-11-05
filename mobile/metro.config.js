const path = require('node:path');

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = withNativeWind(getDefaultConfig(__dirname), { input: './global.css' });

// NativeWind's helper library reads React Native's ImageBackground when the app starts, and React
// Native prints a deprecation warning for that. We give only that one file a quiet copy of
// "react-native". Remove this when a newer NativeWind no longer does it. See docs/config-files.md.
const nativewindComponents = path.join(
  'react-native-css-interop',
  'dist',
  'runtime',
  'components.js',
);
const quietReactNative = path.resolve(__dirname, 'metro-quiet-react-native.js');
const resolveNormally = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react-native' && context.originModulePath.endsWith(nativewindComponents)) {
    return { type: 'sourceFile', filePath: quietReactNative };
  }
  return (resolveNormally ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
