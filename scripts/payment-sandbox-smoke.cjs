const assert = require('node:assert/strict');
const { once } = require('node:events');
const path = require('node:path');
const mongoose = require(require.resolve('mongoose', { paths: [path.resolve('server')] }));
const handler = require('../api/payment-test');
async function smoke() {
  assert.match(
    process.env.MONGO_URI,
    /^mongodb:\/\/127\.0\.0\.1:\d+\/kisan_test\?replicaSet=kisanVerify$/,
  );
  const server = require('express')().use(handler).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/payment-test/api/';
  try {
    delete process.env.PAYMENT_SANDBOX;
    assert.equal((await fetch(url + 'ready')).status, 404);
    Object.assign(process.env, {
      PAYMENT_SANDBOX: 'enabled',
      RAZORPAY_TEST_KEY_ID: 'rzp_test_fixture',
      RAZORPAY_TEST_KEY_SECRET: 'fixture',
      RAZORPAY_TEST_WEBHOOK_SECRET: 'test-hook',
    });
    assert.equal((await fetch(url + 'auth/register', { method: 'POST' })).status, 404);
    assert.equal((await fetch(url + 'jobs/mandi')).status, 404);
    const response = await fetch(url + 'payments/config');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { test: true, enabled: true });
    assert.equal(mongoose.connection.name, 'kisan_setu_payment_test');
    assert.equal((await (await fetch(url + 'listings')).json()).totalCount, 0);
    assert.equal(
      (
        await fetch(url + 'payments/webhook', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{}',
        })
      ).status,
      400,
    );
    const logout = await fetch(url + 'auth/logout', {
      method: 'POST',
      headers: { 'X-Kisan-Request': '1' },
    });
    assert.match(logout.headers.get('set-cookie'), /^__Host-kisan-payment-test=/);
    process.env.RAZORPAY_KEY_ID = 'rzp_live_fixture';
    assert.equal((await (await fetch(url + 'payments/config')).json()).enabled, false);
    console.log('Payment sandbox isolation and rejection checks passed');
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}
smoke().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
