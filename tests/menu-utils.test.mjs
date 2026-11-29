import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readMenuCategory, readMenuItem, filterMenu, sortMenu, mediaUrl, menuTaxLabel } from '../src/features/menu/menu.utils.ts';
const data = { businessId: 'cafe', categoryId: 'coffee', active: true, available: true, name: 'Latte', price: 140 };
test('only valid active branch menu items become customer dishes', () => {
  for (const override of [{ businessId: 'other' }, { active: false }, { name: '' }, { price: -1 }, { price: Infinity }, { price: '140' }]) assert.equal(readMenuItem('latte', { ...data, ...override }, 'cafe'), null);
  assert.equal(readMenuCategory('coffee', { businessId: 'other', active: true, name: 'Coffee' }, 'cafe'), null);
  assert.equal(readMenuItem('latte', { ...data, trackStock: true, stockQuantity: 0 }, 'cafe').available, false);
  assert.equal(readMenuItem('latte', data, 'cafe').taxRate, 5);
});
test('search and categories include all matches and exclude hidden categories', () => {
  const categories = [{ id: 'coffee', name: 'Coffee', sortOrder: 1 }, { id: 'pasta', name: 'Pasta', sortOrder: 2 }];
  const items = [readMenuItem('latte', data, 'cafe'), readMenuItem('espresso', { ...data, name: 'Espresso' }, 'cafe'), readMenuItem('penne', { ...data, name: 'Penne', categoryId: 'pasta', description: 'Tomato sauce' }, 'cafe'), readMenuItem('hidden', { ...data, categoryId: 'hidden' }, 'cafe')];
  assert.equal(filterMenu(items, categories, null, '').length, 3);
  assert.equal(filterMenu(items, categories, 'coffee', '').length, 2);
  assert.equal(filterMenu(items, categories, null, ' COFFEE ').length, 2);
  assert.equal(filterMenu(items, categories, null, 'tomato')[0].id, 'penne');
  assert.equal(filterMenu(items, categories, 'coffee', 'tomato').length, 0);
});
test('media rejects malformed, non-https and credential-bearing URLs', () => {
  for (const value of [null, {}, 'javascript:alert(1)', 'file:///tmp/test.mp4', 'http://example.com/a.jpg', 'https://user:pass@example.com/a.mp4', 'bad']) assert.equal(mediaUrl(value), null);
  assert.equal(mediaUrl('https://example.com/a.mp4'), 'https://example.com/a.mp4');
});
test('menu search matches accent-insensitive words across dish, category and description', () => {
  const categories = [{ id: 'coffee', name: 'Café' }, { id: 'tea', name: 'Tea' }];
  const items = [
    readMenuItem('latte', { ...data, description: 'With oat milk' }, 'cafe'),
    readMenuItem('hidden', { ...data, categoryId: 'hidden', description: 'Café with oat milk' }, 'cafe'),
  ];
  assert.deepEqual(filterMenu(items, categories, null, ' OAT   cafe latte ').map(item => item.id), ['latte']);
  assert.deepEqual(filterMenu(items, categories, 'tea', 'oat cafe latte'), []);
  assert.deepEqual(filterMenu(items, categories, null, 'oat cafe iced'), []);
  assert.deepEqual(filterMenu(items, categories, null, '   ').map(item => item.id), ['latte']);
});
test('menu items read staff highlights and handle legacy dishes and cleared GIFs', () => {
  const legacy = readMenuItem('latte', data, 'cafe');
  assert.equal(legacy.popular, false);
  assert.equal(legacy.gifUrl, null);

  const gifUrl = 'https://example.com/latte.gif';
  const item = readMenuItem('latte', { ...data, popular: true, gifUrl }, 'cafe');
  assert.equal(item.popular, true);
  assert.equal(item.gifUrl, gifUrl);
  assert.equal(readMenuItem('latte', { ...data, popular: false, gifUrl: null }, 'cafe').gifUrl, null);
});
test('sort order and tax information match staff menu semantics', () => {
  const item = readMenuItem('latte', data, 'cafe');
  assert.equal(menuTaxLabel(item), 'Taxes included');
  assert.equal(menuTaxLabel({ ...item, taxMode: 'exclusive' }), '+ 5% GST');
  assert.deepEqual(sortMenu([{ name: 'Z', sortOrder: 2 }, { name: 'B', sortOrder: 1 }, { name: 'A', sortOrder: 1 }]).map(i => i.name), ['A', 'B', 'Z']);
});
