const { expect } = require('chai');
const mongoose = require('mongoose');
const db = require('../helpers/a2TestDatabase');

(db.enabled ? describe : describe.skip)('A2 integration database smoke check', function () {
  this.timeout(30000);
  let uri;
  before(async function () { uri = db.configureA2TestEnvironment(); await db.connectA2TestDatabase(uri); });
  after(async function () { await db.disconnectA2TestDatabase(); });

  it('connects to the dedicated test database only', async function () {
    expect(mongoose.connection.name).to.equal(db.DATABASE);
    expect((await mongoose.connection.db.admin().ping()).ok).to.equal(1);
  });
});
