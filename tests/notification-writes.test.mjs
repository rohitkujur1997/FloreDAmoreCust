import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
function setup() {
  const storage = new Map(); let token = 'token1', writes = 0, readAt = null, readWrites = 0;
  const auth = { currentUser: { uid: 'alice' } };
  const mocks = {
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async k => storage.get(k) ?? null, setItem: async (k, v) => { storage.set(k, v); }, removeItem: async k => { storage.delete(k); } } },
    '@/src/firebase/auth': { auth }, 'react-native': { Platform: { OS: 'ios' } }, 'expo-device': { isDevice: true, osName: 'iOS', deviceName: 'test' },
    'expo-notifications': { getPermissionsAsync: async () => ({ status: 'granted' }), getExpoPushTokenAsync: async () => ({ data: token }) },
    'expo-constants': { __esModule: true, default: { expoConfig: { extra: { eas: { projectId: 'test' } } } } },
    'firebase/firestore': { doc: (_db, ...p) => p.join('/'), setDoc: async () => { writes++; }, deleteDoc: async () => {}, serverTimestamp: () => 1, runTransaction: async (_db, fn) => fn({ get: async () => ({ exists: () => true, data: () => ({ readAt }) }), update: () => { readAt = 1; readWrites++; } }) },
    '@/src/firebase/firestore': { db: {} }, '@/src/constants/collections': { COLLECTIONS: { PUSH_TOKENS: 'pushTokens', NOTIFICATIONS: 'notifications' } }, '@/src/constants/config': { APP_CONFIG: { businessId: 'flore-damore' } },
  };
  const js = ts.transpileModule(readFileSync('src/features/notifications/notification.service.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', js)(name => { if (!(name in mocks)) throw Error(name); return mocks[name]; }, module, module.exports);
  return { api: module.exports, counts: () => ({ writes, readWrites }), changeToken: () => { token = 'token2'; } };
}
test('registration shares requests, skips unchanged tokens, and re-registers after sign out', async () => {
  const { api, counts, changeToken } = setup();
  await Promise.all([api.registerPushToken('alice'), api.registerPushToken('alice')]);
  await api.registerPushToken('alice'); assert.equal(counts().writes, 1);
  changeToken(); await api.registerPushToken('alice'); assert.equal(counts().writes, 2);
  await api.unregisterPushToken('alice'); await api.registerPushToken('alice'); assert.equal(counts().writes, 3);
});
test('opening an already-read notification does not rewrite its timestamp', async () => {
  const { api, counts } = setup();
  await api.markNotificationRead('note'); await api.markNotificationRead('note');
  assert.equal(counts().readWrites, 1);
});
