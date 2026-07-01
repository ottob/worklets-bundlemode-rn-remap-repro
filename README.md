# Worklets Bundle Mode × a `react-native`-remapping resolver → infinite recursion

Minimal reproduction for **[react-native-reanimated#9817](https://github.com/software-mansion/react-native-reanimated/issues/9817)**.

## The bug

`react-native-worklets` Bundle Mode redirects every `react-native` import to its shim
(`bundleMode/shims/reactNativeShim.js`), and the shim obtains the real module with
`module.exports = require('react-native')` — a **bare specifier** that re-enters the Metro
resolver. Any resolver that *also* remaps `react-native` — e.g.
[uniwind](https://github.com/uni-stack/uniwind), which rewrites `import 'react-native'` →
`uniwind/components` — intercepts the shim's own request, producing a `shim ↔ replacement`
require cycle that recurses through `NativeModules` at startup:

```
ERROR  [runtime not ready]: RangeError: Maximum call stack size exceeded (native stack depth)
ERROR  [runtime not ready]: Invariant Violation: "main" has not been registered.
```

## What this repro does

- Expo SDK 57, `react-native` 0.86, `react-native-reanimated` 4.5.0, `react-native-worklets` 0.10.0.
- Bundle Mode enabled — see `babel.config.js` and `metro.config.js`.
- `metro.config.js` adds a ~15-line custom resolver that **mimics uniwind**: it rewrites
  `react-native` → `./rnReplacement.js` (a drop-in that re-exports react-native), with an
  `isFromReactNative` guard keyed on the `/react-native/` path segment — which misses the
  shim under `/react-native-worklets/`. That is exactly uniwind's behaviour, reduced to a few
  readable lines so the bug is isolated to `react-native-worklets`.
- `App.tsx` uses a worklet (`useAnimatedStyle`) so Bundle Mode is actually exercised.

## Run

```sh
bun install        # applies the metro / metro-runtime 0.84.4 patches
npx expo run:ios   # dev build — Expo Go won't work (Bundle Mode needs native worklets)
```

**Expected:** the app crashes on launch with the recursion above. Remove the custom resolver
block in `metro.config.js` (or disable Bundle Mode) and the crash disappears — confirming the
interaction.

## Notes reproducing

- The `metro` / `metro-runtime` `0.84.4` patches (taken from the worklets repo, wired via
  `patchedDependencies`) are **required for Bundle Mode to even build** — without the metro
  one you get `Failed to get the SHA-1 for .../react-native-worklets/.worklets/*.js`.
- `@babel/preset-typescript` must be a **7.x** version (matching Babel 7 core); with 8.x the
  extracted worklets keep TypeScript syntax and fail to parse.

## Proposed fix

See the issue — have the shim require a worklets-internal *sentinel* specifier that no other
resolver matches, resolved to the real react-native path inside Bundle Mode's resolver.
