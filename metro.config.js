// Metro configuration for Expo
// Ensures that WebAssembly files used by `expo-sqlite` on web (wa-sqlite) can be bundled.
// Without this, `expo export --platform=all` may fail with:
// "Unable to resolve module ./wa-sqlite/wa-sqlite.wasm"

const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.resolver.assetExts = Array.from(
  new Set([...(config.resolver.assetExts ?? []), "wasm"])
);

module.exports = config;


