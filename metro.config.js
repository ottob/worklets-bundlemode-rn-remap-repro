// Repro for: Worklets Bundle Mode breaks when another Metro resolver remaps the
// `react-native` specifier. Real-world trigger: uniwind (https://github.com/uni-stack/uniwind),
// which rewrites `import 'react-native'` -> `uniwind/components`. This repro mimics
// that behaviour with a tiny custom resolver so the bug is isolated to react-native-worklets.
const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')
const { getBundleModeMetroConfig } = require('react-native-worklets/bundleMode')

// Enable Worklets Bundle Mode (inner resolver).
const config = getBundleModeMetroConfig(getDefaultConfig(__dirname))

// --- Mimic a `react-native`-remapping resolver such as uniwind (outer resolver) ---
// uniwind rewrites every `react-native` import to a drop-in replacement, with a guard
// that lets modules whose path contains `/react-native/` reach the real module. The
// worklets Bundle Mode shim lives under `/react-native-worklets/`, so the guard misses
// it: the shim's own `require('react-native')` is rewritten to the replacement, and the
// replacement's `require('react-native')` is redirected by Bundle Mode back to the shim
// -> a shim <-> replacement require cycle that recurses through NativeModules at startup.
const rnReplacement = path.resolve(__dirname, 'rnReplacement.js')
const baseResolveRequest = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const isFromReactNative =
    !!context.originModulePath &&
    (context.originModulePath.includes(`${path.sep}react-native${path.sep}`) ||
      context.originModulePath.includes(`${path.sep}@react-native${path.sep}`))

  if (
    moduleName === 'react-native' &&
    context.originModulePath !== rnReplacement &&
    !isFromReactNative
  ) {
    return { type: 'sourceFile', filePath: rnReplacement }
  }

  return baseResolveRequest
    ? baseResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform)
}

module.exports = config
