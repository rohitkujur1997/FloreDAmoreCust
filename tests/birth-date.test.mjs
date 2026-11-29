import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidBirthDate } from '../src/utils/birth-date.ts';
import { toDateOnlyString } from '../src/utils/date.utils.ts';

test('birthdays keep the selected calendar day across time zones', () => {
  const previous = process.env.TZ;
  try {
    for (const zone of ['Asia/Kolkata', 'Pacific/Kiritimati', 'America/Los_Angeles']) {
      process.env.TZ = zone;
      assert.equal(toDateOnlyString(new Date(2000, 0, 1)), '2000-01-01');
      assert.equal(toDateOnlyString(new Date(2024, 1, 29)), '2024-02-29');
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test('birthday validation rejects impossible and future calendar dates', () => {
  const today = new Date(2026, 10, 16, 12);
  for (const value of ['2025-02-29', '2024-02-30', '2026-13-01', '2026-00-10', '2026-11-17', 'invalid', '', '2026-1-1']) {
    assert.equal(isValidBirthDate(value, today), false, value);
  }
  for (const value of ['2000-01-01', '2024-02-29', '2026-11-16']) {
    assert.equal(isValidBirthDate(value, today), true, value);
  }
});
