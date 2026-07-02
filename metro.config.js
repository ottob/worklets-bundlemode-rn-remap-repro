// Repro for react-native-reanimated#9817: Worklets Bundle Mode breaks when another
// Metro resolver remaps the `react-native` specifier. Here the remapper is real uniwind
// (https://github.com/uni-stack/uniwind), which rewrites `import 'react-native'` ->
// `uniwind/components`.
//
// Bundle Mode redirects every `react-native` import to its shim, whose own
// `require('react-native')` is then rewritten by uniwind to `uniwind/components`;
// uniwind/components' internal `require('react-native')` is redirected by Bundle Mode
// back to the shim -> a `shim <-> uniwind/components` require cycle that recurses through
// `NativeModules` at startup ("Maximum call stack size exceeded").
const { getDefaultConfig } = require('expo/metro-config')
const { getBundleModeMetroConfig } = require('react-native-worklets/bundleMode')
const { withUniwindConfig } = require('uniwind/metro')

// Worklets Bundle Mode (inner), then uniwind (outer) — same layering as a real app.
const config = getBundleModeMetroConfig(getDefaultConfig(__dirname))

module.exports = withUniwindConfig(config, {
  cssEntryFile: './global.css',
  dtsFile: './uniwind-types.d.ts',
})
