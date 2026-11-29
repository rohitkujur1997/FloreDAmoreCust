import assert from 'node:assert/strict';
import { test } from 'node:test';
import { menuBranches, readBranch, receiptBranchName } from '../src/features/branches/branch.utils.ts';
test('menu selection excludes test and archived branches, and rejects mismatched records', () => {
  const branches = [readBranch('flore-damore', { name: "Flore D'Amore", active: true }), readBranch('real', { name: 'Indrapuri', active: true }), readBranch('closed', { name: 'Closed', active: false })];
  assert.deepEqual(menuBranches(branches).map(b => b.businessId), ['real']);
  assert.equal(readBranch('real', { businessId: 'other' }), null);
  assert.equal(receiptBranchName(branches, 'closed'), 'Closed');
  assert.match(receiptBranchName(branches, 'flore-damore'), /Test branch/);
  assert.equal(receiptBranchName(branches, 'missing'), 'missing');
});
