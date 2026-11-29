const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

// Both apps deploy to the same Firestore database. An older copy can silently
// undo protections or break the other app even when its own tests pass.
const customer = resolve(__dirname, '../firestore.shared.rules');
const staff = resolve(__dirname, '../../flore-damore-staff/firestore.rules');
try {
  if (readFileSync(customer, 'utf8') !== readFileSync(staff, 'utf8')) {
    throw new Error('Customer and staff Firestore rules differ. Review and synchronize both files before deploying.');
  }
  console.log('Customer and staff Firestore rules match.');
} catch (error) {
  console.error(error.code === 'ENOENT'
    ? 'The sibling flore-damore-staff checkout is required to verify shared rules before deployment.'
    : error.message);
  process.exitCode = 1;
}
