// Opt-in helper for A2 integration tests against a real, dedicated MongoDB.
// CI sets A2_TEST_MONGO_URI and A2_TEST_JWT_SECRET; locally they come from the
// private, git-ignored file backend/.env.a2-test.local.
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const DATABASE = 'hm_a2_test';
const enabled = process.env.RUN_A2_DB_TESTS === '1';

function configureA2TestEnvironment() {
  if (!enabled) throw new Error('A2 integration tests require RUN_A2_DB_TESTS=1.');
  const file = path.join(__dirname, '../../.env.a2-test.local');
  const local = fs.existsSync(file) ? require('dotenv').parse(fs.readFileSync(file)) : {};
  const uri = process.env.A2_TEST_MONGO_URI || local.A2_TEST_MONGO_URI;
  const secret = process.env.A2_TEST_JWT_SECRET || local.A2_TEST_JWT_SECRET;
  let valid = false;
  try { const parsed = new URL(uri); valid = ['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) && parsed.pathname === '/' + DATABASE && !parsed.searchParams.has('dbName'); } catch { /* reported below */ }
  if (!valid) throw new Error('Set A2_TEST_MONGO_URI to the dedicated ' + DATABASE + ' database.');
  if (!secret || secret.length < 32) throw new Error('Set A2_TEST_JWT_SECRET to at least 32 characters.');
  // Must run before server.js is required so AppConfig and auth read these values.
  process.env.MONGO_URI = uri;
  process.env.JWT_SECRET = secret;
  process.env.NODE_ENV = 'test';
  return uri;
}

async function connectA2TestDatabase(uri, models = []) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  if (mongoose.connection.name !== DATABASE) throw new Error('Refusing to write outside ' + DATABASE + '.');
  for (const model of models) await model.init();
}

async function clearA2Collections() {
  if (mongoose.connection.name !== DATABASE) throw new Error('Refusing to clear outside ' + DATABASE + '.');
  for (const collection of Object.values(mongoose.connection.collections)) await collection.deleteMany({});
}

async function disconnectA2TestDatabase() { await mongoose.disconnect(); }

module.exports = { DATABASE, enabled, configureA2TestEnvironment, connectA2TestDatabase, clearA2Collections, disconnectA2TestDatabase };
