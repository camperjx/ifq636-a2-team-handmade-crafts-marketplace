const { expect } = require('chai');
const AppConfig = require('../config/AppConfig');

describe('AppConfig singleton', function () {
  const ready = { MONGO_URI: 'mongodb://127.0.0.1:27017/hm_a2_test', JWT_SECRET: 'x'.repeat(32) };
  // Other test files import server.js, which already called load(); start each case clean.
  beforeEach(function () { AppConfig.resetForTests(); });
  afterEach(function () { AppConfig.resetForTests(); });

  it('returns the same instance for every load', function () {
    const first = AppConfig.load({ ...ready, PORT: '5002' });
    expect(AppConfig.load({ PORT: '9999' })).to.equal(first);
    expect(first.port).to.equal(5002);
  });
  it('cannot be constructed directly', function () {
    expect(() => new AppConfig()).to.throw('Use AppConfig.load()');
  });
  it('exposes read-only values', function () {
    const config = AppConfig.load(ready);
    config.port = 1;
    expect(config.port).to.equal(5001);
    expect(Object.keys(config)).to.deep.equal([]);
  });
  it('treats only NODE_ENV=production as production', function () {
    expect(AppConfig.load({ NODE_ENV: 'production' }).production).to.equal(true);
    AppConfig.resetForTests();
    expect(AppConfig.load({ NODE_ENV: 'prod' }).production).to.equal(false);
  });
  it('loads without database settings so modules can be imported in tests', function () {
    expect(() => AppConfig.load({})).not.to.throw();
  });
  for (const [label, env, message] of [
    ['missing MONGO_URI', { JWT_SECRET: 'x' }, 'Missing required server configuration.'],
    ['missing JWT_SECRET', { MONGO_URI: ready.MONGO_URI }, 'Missing required server configuration.'],
    ['port 0', { ...ready, PORT: '0' }, 'Invalid port.'],
    ['port 70000', { ...ready, PORT: '70000' }, 'Invalid port.'],
    ['port abc', { ...ready, PORT: 'abc' }, 'Invalid port.'],
  ]) it('fails fast on ' + label, function () {
    expect(() => AppConfig.load(env).assertServerReady()).to.throw(message);
  });
  it('accepts a complete configuration', function () {
    expect(() => AppConfig.load(ready).assertServerReady()).not.to.throw();
  });
});
