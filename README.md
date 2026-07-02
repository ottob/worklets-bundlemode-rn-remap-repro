# Worklets Bundle Mode × uniwind → infinite recursion

Minimal reproduction for **[react-native-reanimated#9817](https://github.com/software-mansion/react-native-reanimated/issues/9817)**.

## The bug

`react-native-worklets` Bundle Mode redirects every `react-native` import to its shim
(`bundleMode/shims/reactNativeShim.js`), and the shim obtains the real module with
`module.exports = require('react-native')` — a **bare specifier** that re-enters the Metro
resolver. [uniwind](https://github.com/uni-stack/uniwind) *also* remaps `react-native` (it
rewrites `import 'react-native'` → `uniwind/components`), so it intercepts the shim's own
request: the shim resolves to `uniwind/components`, and `uniwind/components`' internal
`require('react-native')` is redirected by Bundle Mode back to the shim. That
`shim ↔ uniwind/components` require cycle recurses through `NativeModules` at startup:

```
ERROR  [runtime not ready]: RangeError: Maximum call stack size exceeded (native stack depth)
ERROR  [runtime not ready]: Invariant Violation: "main" has not been registered.
```

## What this repro does

- Expo SDK 57, `react-native` 0.86, `react-native-reanimated` 4.5.0, `react-native-worklets` 0.10.0, `uniwind` 1.10.0.
- Bundle Mode enabled — see `babel.config.js` and `metro.config.js`.
- `metro.config.js` layers `getBundleModeMetroConfig` (inner) then `withUniwindConfig` (outer),
  the same ordering a real app uses.
- `App.tsx` uses a worklet (`useAnimatedStyle`) so Bundle Mode is exercised, and uniwind
  `className`s so uniwind's `react-native` → `uniwind/components` rewrite is engaged.

## Run

```sh
bun install
bun ios          # opens in Expo Go; a dev build (npx expo run:ios) crashes the same way
```

**Expected:** the app crashes on launch with the recursion above. Drop `withUniwindConfig`
(or disable Bundle Mode) in `metro.config.js` and it boots — confirming the interaction.

## Notes reproducing

- The `metro` / `metro-runtime` `0.84.4` patches (taken from the worklets repo, wired via
  `patchedDependencies`) are **required for Bundle Mode to even build** — without the metro
  one you get `Failed to get the SHA-1 for .../react-native-worklets/.worklets/*.js`.
- `@babel/preset-typescript` must be a **7.x** version (matching Babel 7 core); with 8.x the
  extracted worklets keep TypeScript syntax and fail to parse.

## Proposed fix

See the issue — have the shim require a worklets-internal *sentinel* specifier that no other
resolver matches, resolved to the real react-native path inside Bundle Mode's resolver.
