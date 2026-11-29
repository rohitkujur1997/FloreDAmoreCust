import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serviceProblem } from '../src/utils/service-error.ts';
import { selectedMenuBranch, TEST_BRANCH_ID } from '../src/features/branches/branch.utils.ts';
test('quota is distinguished from connection, access and session errors', () => {
  assert.equal(serviceProblem({ code: 'resource-exhausted' }).reference, 'SERVICE_LIMIT');
  assert.equal(serviceProblem({ code: 'firestore/resource-exhausted' }).reference, 'SERVICE_LIMIT');
  assert.equal(serviceProblem({ code: 'unavailable' }).reference, 'CONNECTION');
  assert.equal(serviceProblem({ code: 'permission-denied' }).reference, 'ACCESS');
  assert.equal(serviceProblem({ code: 'unauthenticated' }).reference, 'SESSION');
  assert.equal(serviceProblem(new Error('Quota exceeded.')).reference, 'SERVICE_LIMIT');
  assert.doesNotMatch(serviceProblem({ code: 'resource-exhausted' }).message, /daily.*exceeded/);
});
test('testing branch requires explicit selection, never automatic fallback or saved ID alone', () => {
  const real = { businessId: 'real', name: 'Real', address: '', active: true };
  assert.equal(selectedMenuBranch([real], TEST_BRANCH_ID, false), real);
  assert.equal(selectedMenuBranch([], null, true), null);
  assert.equal(selectedMenuBranch([], TEST_BRANCH_ID, false), null);
  assert.equal(selectedMenuBranch([], TEST_BRANCH_ID, true).businessId, TEST_BRANCH_ID);
});
