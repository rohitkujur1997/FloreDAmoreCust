import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createReadCache } from '../src/cache/cache-store.ts';
function setup() {
  const disk = new Map([['auth-token', 'keep'], ['menu-branch:alice', 'branch-a']]);
  const storage = { getItem: async k => disk.get(k) ?? null, setItem: async (k, v) => { disk.set(k, v); }, removeItem: async k => { disk.delete(k); } };
  let now = 1000;
  return { disk, storage, cache: createReadCache(storage, () => now), advance: ms => { now += ms; } };
}
test('fresh results skip network reads, expiry and manual refresh fetch again', async () => {
  const { cache, advance } = setup(); let reads = 0;
  const fetch = async () => ++reads;
  assert.equal(await cache.get('orders:a', 100, fetch), 1);
  assert.equal(await cache.get('orders:a', 100, fetch), 1);
  advance(101);
  assert.equal(await cache.get('orders:a', 100, fetch), 2);
  assert.equal(await cache.get('orders:a', 100, fetch, true), 3);
});
test('concurrent screens share a fetch; accounts and branches stay separate', async () => {
  const { cache } = setup(); let reads = 0;
  const fetch = async () => ++reads;
  assert.deepEqual(await Promise.all([cache.get('menu:a:one', 100, fetch), cache.get('menu:a:one', 100, fetch)]), [1, 1]);
  assert.equal(await cache.get('menu:a:two', 100, fetch), 2);
  assert.equal(await cache.get('menu:b:one', 100, fetch), 3);
});
test('menus survive restarts; private history stays in memory; clear preserves auth and preferences', async () => {
  const { cache, storage, disk } = setup();
  await cache.get('menu:a:one', 300000, async () => ['latte']);
  await cache.get('orders:a', 60000, async () => ['private bill']);
  const restarted = createReadCache(storage, () => 1000);
  assert.deepEqual(await restarted.get('menu:a:one', 300000, async () => { throw Error('should not fetch'); }), ['latte']);
  assert.deepEqual(await restarted.get('orders:a', 60000, async () => ['fresh bill']), ['fresh bill']);
  await restarted.clear();
  assert.deepEqual([...disk], [['auth-token', 'keep'], ['menu-branch:alice', 'branch-a']]);
});
test('clearing during a fetch prevents late results from repopulating cache', async () => {
  const { cache, disk } = setup(); let resolve;
  const pending = cache.get('menu:a:one', 100, () => new Promise(r => { resolve = r; }));
  await new Promise(r => setImmediate(r));
  await cache.clear(); resolve('old'); await pending;
  assert.equal(disk.has('flore:read-cache:v1'), false);
  assert.equal(await cache.get('menu:a:one', 100, async () => 'new'), 'new');
});
test('failed fetches and malformed storage are not cached', async () => {
  const { cache, disk } = setup(); disk.set('flore:read-cache:v1', '{bad');
  await assert.rejects(cache.get('menu:a:one', 100, async () => { throw Error('offline'); }));
  assert.equal(await cache.get('menu:a:one', 100, async () => 'recovered'), 'recovered');
});
test('clear waits for a pending disk write and new reads cannot reuse the removed data', async () => {
  const disk = new Map(); let finishWrite;
  const storage = { getItem: async k => disk.get(k) ?? null, setItem: (k, v) => new Promise(resolve => { finishWrite = () => { disk.set(k, v); resolve(); }; }), removeItem: async k => { disk.delete(k); } };
  const cache = createReadCache(storage, () => 1000);
  const first = cache.get('menu:a:one', 100, async () => 'old');
  await new Promise(resolve => setImmediate(resolve));
  const clearing = cache.clear();
  finishWrite(); await first; await clearing;
  assert.equal(disk.size, 0);
  const next = cache.get('menu:a:one', 100, async () => 'new');
  await new Promise(resolve => setImmediate(resolve));
  finishWrite(); assert.equal(await next, 'new');
});
