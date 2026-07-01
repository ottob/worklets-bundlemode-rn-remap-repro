// Mimics uniwind/components: a drop-in that re-exports the real react-native.
// Its own `require('react-native')` is intended to reach the real module (the
// metro.config guard skips remapping when the request originates from here),
// but Worklets Bundle Mode redirects it to its shim, and the shim is redirected
// back here -> the require cycle that causes the recursion.
module.exports = require('react-native')
