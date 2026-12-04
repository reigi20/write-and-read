// Import this FIRST in every test file: it must run before ../src/config.js is loaded.
process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4'; // fast hashing in tests
process.env.JWT_SECRET = 'test-secret';
process.env.STRIPE_SECRET_KEY = 'sk_test_dummy_for_tests';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgres://postgres:postgres@localhost:5432/write_and_read_test';

// Tests delete data, so refuse to run against anything that is not clearly a test database.
const dbName = new URL(process.env.DATABASE_URL).pathname.replace('/', '');
if (!dbName.endsWith('_test')) {
  throw new Error(`Refusing to run tests on database "${dbName}". Its name must end with "_test".`);
}
