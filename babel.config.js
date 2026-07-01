module.exports = function (api) {
  api.cache(true)
  return {
    // babel-preset-expo auto-injects react-native-worklets/plugin without options
    // and does not dedupe a manual copy, so disable that and add the plugin
    // explicitly with Bundle Mode enabled.
    presets: [['babel-preset-expo', { worklets: false, reanimated: false }]],
    plugins: [['react-native-worklets/plugin', { bundleMode: true, strictGlobal: true }]],
  }
}
