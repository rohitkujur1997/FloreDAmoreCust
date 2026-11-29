import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const compiled = ts.transpileModule(readFileSync('src/components/DishVideo.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;

function load(platform, nativeAvailable) {
  let playerImports = 0;
  const opened = [];
  const Player = () => null;
  const exports = {};
  vm.runInNewContext(compiled, { exports, require: name => {
    if (name === 'expo') return { requireOptionalNativeModule: () => nativeAvailable ? {} : null };
    if (name === 'react-native') return { Platform: { OS: platform }, StyleSheet: { create: value => value }, View: 'View', Text: 'Text', Alert: { alert() {} }, Linking: { openURL: async uri => { opened.push(uri); } } };
    if (name === './DishVideoPlayer') {
      playerImports++;
      if (platform !== 'web' && !nativeAvailable) throw new Error("Cannot find native module 'ExpoVideo'");
      return { default: Player };
    }
    if (name === './AppButton') return { __esModule: true, default: 'AppButton' };
    if (name === '@/src/theme/theme') return { colors: {} };
    return require(name);
  } });
  return { Component: exports.default, Player, opened, get playerImports() { return playerImports; } };
}

test('older iOS and Android clients import and render without loading ExpoVideo', async () => {
  for (const platform of ['ios', 'android']) {
    const loaded = load(platform, false);
    const view = loaded.Component({ uri: 'https://example.com/dish.mp4', onRetry() {} });
    assert.equal(loaded.playerImports, 0);
    const button = view.props.children.find(child => child.type === 'AppButton');
    assert.equal(button.props.title, 'Open video');
    button.props.onPress();
    await Promise.resolve();
    assert.deepEqual(loaded.opened, ['https://example.com/dish.mp4']);
  }
});
test('new native clients and web keep the in-app video player', () => {
  for (const [platform, available] of [['ios', true], ['android', true], ['web', false]]) {
    const loaded = load(platform, available);
    const onRetry = () => {};
    const view = loaded.Component({ uri: 'https://example.com/dish.mp4', onRetry });
    assert.equal(loaded.playerImports, 1);
    assert.equal(view.type, loaded.Player);
    assert.equal(view.props.onRetry, onRetry);
  }
});
