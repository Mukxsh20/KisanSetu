const { once } = require('node:events');
const assert = require('node:assert/strict');
const path = require('node:path');
const mongoose = require(require.resolve('mongoose', { paths: [path.resolve('server')] }));
const handler = require('../api/index');
async function smoke() {
  if (
    !/^mongodb:\/\/127\.0\.0\.1:\d+\/kisan_test\?replicaSet=kisanVerify$/.test(
      process.env.MONGO_URI,
    )
  )
    throw Error('Use npm run verify');
  const server = require('express')().use(handler).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/api/';
    const endpoints = ['ready', 'health', 'openapi.json', 'listings', 'payments/config'];
    const responses = await Promise.all(endpoints.map((p) => fetch(url + p)));
    for (const response of responses) assert.equal(response.status, 200);
    assert.equal((await responses[0].json()).ready, true);
    assert.equal((await responses.at(-1).json()).enabled, false);
    const post = (route, body, origin = process.env.CLIENT_URL) =>
      fetch(url + route, {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Kisan-Request': '1' },
        body: JSON.stringify(body),
      });
    assert.equal((await post('auth/login', {}, 'https://other.example.invalid')).status, 403);
    assert.equal(
      (await post('auth/login', { phone: '9876543210', password: 'password123' })).status,
      401,
    );
    const response = await post('auth/register', {
      role: 'buyer',
      username: 'smoke_test',
      name: 'Smoke Test',
      phone: '9112223334',
      password: 'OfflineTest123',
    });
    assert.equal(response.status, 201);
    const cookie = response.headers.get('set-cookie');
    for (const part of ['__Host-kisan=', 'Secure', 'HttpOnly', 'SameSite=Lax'])
      assert.ok(cookie.includes(part));
    console.log('Production-mode API entry point, origin checks and session cookies passed');
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}
smoke().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
