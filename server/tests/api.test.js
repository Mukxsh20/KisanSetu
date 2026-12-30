const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const mongoose = require('mongoose');
if (
  process.env.NODE_ENV !== 'test' ||
  !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/kisan_test(\?replicaSet=[\w-]+)?$/.test(
    process.env.MONGO_URI || '',
  )
) {
  throw new Error('Use an isolated local kisan_test database with NODE_ENV=test.');
}
const { app } = require('../src/index');
const { env } = require('../src/config/env');
const { connectDB } = require('../src/config/db');

let server;
let baseUrl;

test.before(async () => {
  await connectDB(env.MONGO_URI);
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.connection.close();
});

test('GET /api/health returns 200 and healthy status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.status, 'healthy');
});

test('POST /api/auth/login allows Demo Farmer login and sets a session cookie', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kisan-Request': '1' },
    body: JSON.stringify({ phone: '9876543210', password: 'password123' }),
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.success, true);
  assert.strictEqual(data.user.role, 'farmer');
  assert.equal(data.token, undefined);
  assert.match(res.headers.get('set-cookie'), /HttpOnly/);
});

test('POST /api/auth/login allows Demo Buyer login and sets a session cookie', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kisan-Request': '1' },
    body: JSON.stringify({ phone: '9123456780', password: 'password123' }),
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.success, true);
  assert.strictEqual(data.user.role, 'buyer');
  assert.equal(data.token, undefined);
  assert.match(res.headers.get('set-cookie'), /HttpOnly/);
});

test('POST /api/auth/login rejects invalid credentials', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kisan-Request': '1' },
    body: JSON.stringify({ phone: '9876543210', password: 'wrongpassword' }),
  });
  const data = await res.json();
  assert.strictEqual(res.status, 401);
  assert.strictEqual(data.success, false);
});

test('GET /api/listings supports pagination and filtering', async () => {
  const res = await fetch(`${baseUrl}/api/listings?limit=4&page=1`);
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.success, true);
  assert.ok(data.listings.length <= 4);
  assert.ok(data.totalCount > 0);
  assert.strictEqual(data.currentPage, 1);
});

test('GET /api/listings with $geoNear calculates distance for buyer in Pune', async () => {
  // Pune coordinates: 73.8567, 18.5204
  const res = await fetch(`${baseUrl}/api/listings?near=73.8567,18.5204&maxDistanceKm=200`);
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.success, true);
  assert.ok(data.listings.length > 0);
  // Nearest listings should have distanceKm defined
  const first = data.listings[0];
  assert.ok(first.distanceKm !== undefined);
  assert.ok(first.distanceKm <= 200);
});

test('GET /api/price-trends returns historical price data', async () => {
  const res = await fetch(`${baseUrl}/api/price-trends?crop=Wheat&district=Pune`);
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.success, true);
  assert.strictEqual(data.crop, 'Wheat');
  assert.strictEqual(data.district, 'Pune');
  assert.ok(data.trends.length > 0);
  assert.ok(data.benchmarkPrice > 0);
  assert.ok(data.fairPriceFloor > 0);
});

test('GET /api/admin/farmers/pending is protected and rejected for non-admin', async () => {
  // Try with buyer token
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kisan-Request': '1' },
    body: JSON.stringify({ phone: '9123456780', password: 'password123' }),
  });
  const token = loginRes.headers.get('set-cookie').split(';')[0];

  const res = await fetch(`${baseUrl}/api/admin/farmers/pending`, {
    headers: { Cookie: token },
  });
  assert.strictEqual(res.status, 403);
});

test('Admin flow: view pending farmers and verify farmer KYC', async () => {
  // Login as admin
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kisan-Request': '1' },
    body: JSON.stringify({ phone: '9999999999', password: 'admin123' }),
  });
  const adminToken = loginRes.headers.get('set-cookie').split(';')[0];

  // Get pending farmers
  const pendingRes = await fetch(`${baseUrl}/api/admin/farmers/pending`, {
    headers: { Cookie: adminToken },
  });
  const pendingData = await pendingRes.json();
  assert.strictEqual(pendingRes.status, 200);
  assert.ok(pendingData.farmers.length > 0);

  const targetFarmer = pendingData.farmers[0];

  // Verify farmer
  const verifyRes = await fetch(`${baseUrl}/api/admin/farmers/${targetFarmer._id}/verify`, {
    method: 'PATCH',
    headers: {
      Cookie: adminToken,
      'Content-Type': 'application/json',
      'X-Kisan-Request': '1',
    },
    body: JSON.stringify({ verified: true, note: 'Approved in test suite' }),
  });
  const verifyData = await verifyRes.json();
  assert.strictEqual(verifyRes.status, 200);
  assert.strictEqual(verifyData.farmer.verified, true);
  await mongoose.model('Farmer').updateOne(
    { _id: targetFarmer._id },
    {
      $set: { verified: false, farmerDetails: targetFarmer.farmerDetails },
    },
  );
});

function request(path, { method = 'GET', cookie, data, headers } = {}) {
  return fetch(baseUrl + '/api/' + path, {
    method,
    headers: {
      'X-Kisan-Request': '1',
      ...(cookie && { Cookie: cookie }),
      ...(data && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: data && JSON.stringify(data),
  });
}

async function login(phone) {
  const res = await request('auth/login', {
    method: 'POST',
    data: { phone, password: 'password123' },
  });
  assert.equal(res.status, 200);
  return res.headers.get('set-cookie').split(';')[0];
}

test('Registration rejects privileged roles and untrusted writes', async () => {
  const data = {
    username: 'restricted_role',
    name: 'Test Account',
    password: 'test-user-password',
    phone: '9111111111',
    role: 'admin',
  };
  const post = (headers) => request('auth/register', { method: 'POST', data, headers });
  assert.equal((await post()).status, 400);
  assert.equal((await post({ Origin: 'https://untrusted.example' })).status, 403);
  assert.equal((await fetch(baseUrl + '/api/auth/register', { method: 'POST' })).status, 403);
});

test('Logout invalidates the session even if the cookie is retained', async () => {
  const cookie = await login('9123456780');
  assert.equal((await request('auth/me', { cookie })).status, 200);
  assert.equal((await request('auth/logout', { method: 'POST', cookie })).status, 204);
  assert.equal((await request('auth/me', { cookie })).status, 401);
});

test('Public responses omit phone and KYC data across search modes', async () => {
  for (const path of [
    'listings',
    'listings?near=73.8567,18.5204',
    'listings?sort=delivery',
    'listings?sort=delivery&near=73.8567,18.5204',
  ]) {
    const { listings } = await (await request(path)).json();
    const { listing } = await (await request('listings/' + listings[0]._id)).json();
    for (const item of [...listings, listing]) {
      assert.ok(item.farmerId);
      assert.equal(item.lowStockKg, undefined);
      assert.equal(item.moderationNote, undefined);
      assert.equal(item.farmerId.phone, undefined);
      assert.equal(item.farmerId.farmerDetails?.kycDocumentNote, undefined);
    }
  }
});

test('Checkout, stock, permissions, cancellations and payment remain consistent', async () => {
  const buyer = await login('9123456780');
  const anotherBuyer = await login('9123456781');
  const seller = await login('9876543210');
  const other = await login('9876543211');
  const created = await request('listings', {
    method: 'POST',
    cookie: seller,
    data: {
      crop: 'Tomato',
      quantityKg: 5,
      pricePerKg: 12.25,
      deliveryFee: 20,
      deliveryDays: 3,
      harvestDate: '2026-01-02',
    },
  });
  assert.equal(created.status, 201);
  const { listing } = await created.json();
  const listingId = listing._id;
  for (const area of ['', '&near=73.8567,18.5204']) {
    const { listings } = await (await request('listings?sort=delivery&limit=50' + area)).json();
    assert.ok(listings.some((l) => l._id === listingId));
    const days = listings.map((l) => l.deliveryDays ?? Infinity);
    assert.deepEqual(
      days,
      [...days].sort((a, b) => a - b),
    );
  }
  const month = await (await request('listings?harvestMonth=2026-01&limit=50')).json();
  assert.ok(month.listings.some((row) => row._id === listingId));
  assert.ok(month.listings.every((row) => row.harvestDate.startsWith('2026-01')));
  const stock = async () =>
    (await (await request('listings/' + listingId)).json()).listing.quantityKg;
  const buy = (key, fields) =>
    request('orders', {
      method: 'POST',
      cookie: buyer,
      headers: { 'Idempotency-Key': listingId + key },
      data: {
        listingId,
        expectedPrice: 12.25,
        expectedDeliveryFee: 20,
        quantityKg: 5,
        deliveryAddress: {
          street: 'Test Road',
          district: 'Pune',
          state: 'Maharashtra',
          pincode: '411001',
          contactPhone: '9123456780',
        },
        ...fields,
      },
    });
  assert.equal((await buy('stale', { expectedPrice: 10 })).status, 409);
  assert.equal((await buy('stale-fee', { expectedDeliveryFee: 0 })).status, 409);
  const responses = await Promise.all([buy('one'), buy('two')]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  const winner = responses[0].status === 201 ? 'one' : 'two';
  const { order } = await responses.find((r) => r.status === 201).json();
  assert.equal(order.totalAmount, 81.25);
  for (const cookie of [buyer, seller]) {
    const all = await (await request('orders/mine?limit=1', { cookie })).json();
    const pending = await (await request('orders/mine?status=pending&limit=1', { cookie })).json();
    assert.equal(all.totalCount, all.summary.purchases);
    assert.deepEqual(pending.summary, all.summary);
    assert.ok(pending.totalCount >= 1 && pending.totalCount <= all.totalCount);
    assert.equal(pending.orders[0].status, 'pending');
  }
  assert.equal(order.deliveryDays, 3);
  const review = (cookie) =>
    request('orders/' + order._id + '/review', {
      method: 'POST',
      cookie,
      data: { rating: 5, comment: 'Fresh tomatoes' },
    });
  assert.equal((await review(buyer)).status, 409);
  assert.equal(await stock(), 0);
  assert.equal((await buy(winner)).status, 200);
  assert.equal((await buy(winner, { quantityKg: 1 })).status, 409);
  const update = (id, status, paymentStatus, cookie = seller) =>
    request('orders/' + id + '/status', {
      method: 'PATCH',
      cookie,
      data: { status, paymentStatus },
    });
  assert.equal((await update(order._id, 'confirmed', undefined, other)).status, 403);
  assert.equal((await update(order._id, 'delivered')).status, 409);
  const cancellations = await Promise.all([1, 2].map(() => update(order._id, 'cancelled')));
  assert.deepEqual(cancellations.map((r) => r.status).sort(), [200, 409]);
  assert.equal(await stock(), 5);
  const retries = await Promise.all([buy('retry'), buy('retry')]);
  assert.deepEqual(retries.map((r) => r.status).sort(), [200, 201]);
  const { order: next } = await retries[0].json();
  assert.equal((await update(next._id, 'confirmed')).status, 200);
  assert.equal((await update(next._id, 'in_transit')).status, 200);
  assert.equal((await update(next._id, 'delivered', 'paid')).status, 409);
  assert.equal((await (await update(next._id, 'delivered')).json()).order.paymentStatus, 'pending');
  assert.equal(
    (await (await update(next._id, 'delivered', 'paid')).json()).order.paymentStatus,
    'paid',
  );
  assert.equal((await update(next._id, 'cancelled')).status, 409);
  const submit = (cookie) =>
    request('orders/' + next._id + '/review', {
      method: 'POST',
      cookie,
      data: { rating: 4, comment: 'Arrived on time' },
    });
  assert.equal((await submit(anotherBuyer)).status, 409);
  assert.equal((await submit(buyer)).status, 201);
  assert.equal((await submit(buyer)).status, 409);
  const detail = await (await request('listings/' + listingId)).json();
  assert.equal(detail.listing.reviews[0].review.rating, 4);
  assert.ok(detail.listing.growerRating.count > 0);
  assert.equal(detail.listing.reviews[0].buyerId, undefined);
  const farm = await (
    await request('listings?farmer=' + listing.farmerId._id + '&onlyVerified=true')
  ).json();
  assert.ok(farm.listings.length > 0);
  assert.ok(farm.listings.every((l) => l.farmerId._id === listing.farmerId._id));
  assert.equal(await stock(), 0);
});

test('Image writes validate file content and return a stored WebP', async () => {
  const cookie = await login('9876543210');
  const upload = (bytes) => {
    const body = new FormData();
    for (const [k, v] of Object.entries({
      crop: 'Tomato',
      quantityKg: 2,
      pricePerKg: 10,
      harvestDate: '2026-01-02',
    }))
      body.append(k, v);
    body.append('images', new Blob([bytes], { type: 'image/png' }), 'photo.png');
    return fetch(baseUrl + '/api/listings', {
      method: 'POST',
      headers: { Cookie: cookie, 'X-Kisan-Request': '1' },
      body,
    });
  };
  assert.equal((await upload('invalid')).status, 400);
  const png = await require('sharp')({
    create: { width: 2, height: 2, channels: 3, background: 'green' },
  })
    .png()
    .toBuffer();
  const res = await upload(png);
  assert.equal(res.status, 201);
  const { listing } = await res.json();
  const image = await fetch(baseUrl + listing.images[0]);
  assert.equal(image.headers.get('content-type'), 'image/webp');
});

test('Buyer shopping data is private, revision checked and cleared only after atomic checkout', async () => {
  const buyer = await login('9123456781');
  const other = await login('9123456780');
  const seller = await login('9876543210');
  const second = await login('9876543211');
  async function create(cookie, crop, deliveryFee) {
    const res = await request('listings', {
      cookie,
      method: 'POST',
      data: {
        crop,
        quantityKg: 8,
        pricePerKg: 12.25,
        deliveryFee,
        harvestDate: '2026-01-02',
      },
    });
    assert.equal(res.status, 201);
    return (await res.json()).listing;
  }
  const a = await create(seller, 'Rice', 20);
  const b = await create(second, 'Apple', 0);
  const snapshot = async (cookie) => await (await request('shopping', { cookie })).json();
  assert.equal((await request('shopping')).status, 401);
  assert.equal((await request('shopping', { cookie: seller })).status, 403);
  const start = await snapshot(buyer);
  const address = {
    label: 'Office',
    street: '100 Market Road',
    district: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    contactPhone: '9123456781',
  };
  const cart = [a, b].map((l) => ({ id: l._id, crop: l.crop, qty: 2.5, price: l.pricePerKg }));
  const data = { revision: start.revision, cart, saved: [cart[0]], addresses: [address] };
  const save = () => request('shopping', { cookie: buyer, method: 'PUT', data });
  assert.equal((await save()).status, 200);
  assert.equal((await save()).status, 409);
  assert.ok(
    !(await snapshot(other)).addresses.some((row) => row.contactPhone === address.contactPhone),
  );
  const items = [a, b].map((l) => ({
    listingId: l._id,
    expectedPrice: 12.25,
    quantityKg: 2.5,
    expectedDeliveryFee: l.deliveryFee,
  }));
  const checkout = (lines = items) =>
    request('orders/checkout', {
      cookie: buyer,
      method: 'POST',
      headers: { 'Idempotency-Key': a._id },
      data: { items: lines, cartRevision: start.revision + 1, deliveryAddress: address },
    });
  const stock = async (id) => (await (await request('listings/' + id)).json()).listing.quantityKg;
  assert.equal((await checkout([items[0], items[0]])).status, 400);
  assert.equal((await checkout([items[0], { ...items[1], expectedPrice: 99 }])).status, 409);
  assert.equal(await stock(a._id), 8);
  assert.equal((await snapshot(buyer)).cart.length, 2);
  const attempts = await Promise.all([checkout(), checkout()]);
  assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 201]);
  const { orders } = await attempts[0].json();
  assert.equal(orders.length, 2);
  assert.deepEqual(
    orders.map((o) => o.totalAmount),
    [50.63, 30.63],
  );
  assert.equal(await stock(a._id), 5.5);
  assert.equal(await stock(b._id), 5.5);
  const after = await snapshot(buyer);
  assert.equal(after.cart.length, 0);
  assert.equal(after.saved.length, 1);
  assert.equal(after.addresses[0].street, address.street);
  assert.equal((await checkout(items.slice(0, 1))).status, 409);
  const cancel = (i, cookie) =>
    request('orders/' + orders[i]._id + '/cancel', { cookie, method: 'POST' });
  assert.equal((await cancel(0, other)).status, 403);
  assert.equal((await cancel(0, buyer)).status, 200);
  assert.equal((await cancel(0, buyer)).status, 409);
  assert.equal(await stock(a._id), 8);
  assert.equal(await stock(b._id), 5.5);
  const path = 'orders/' + orders[1]._id;
  const status = (status, paymentStatus) =>
    request(path + '/status', { cookie: second, method: 'PATCH', data: { status, paymentStatus } });
  for (const next of ['confirmed', 'in_transit', 'delivered'])
    assert.equal((await status(next)).status, 200);
  assert.equal((await cancel(1, buyer)).status, 409);
  const refund = (cookie, action) =>
    request(path + '/refund', {
      cookie,
      method: 'POST',
      data: { action, reason: 'Bruised apples' },
    });
  assert.equal((await refund(buyer, 'request')).status, 409);
  assert.equal((await status('delivered', 'paid')).status, 200);
  assert.equal((await refund(other, 'request')).status, 409);
  assert.equal((await refund(buyer, 'request')).status, 200);
  assert.equal((await refund(buyer, 'approve')).status, 403);
  assert.equal((await refund(seller, 'approve')).status, 409);
  assert.equal((await refund(second, 'approve')).status, 200);
  assert.equal((await refund(buyer, 'received')).status, 200);
  assert.equal((await refund(buyer, 'received')).status, 409);
});

test('Inventory imports, scheduling and moderation preserve checkout integrity', async () => {
  const seller = await login('9876543211');
  const buyer = await login('9123456780');
  const admin = await administrator();
  const crop = 'Batch' + Date.now();
  const row = {
    crop,
    category: 'Vegetables',
    pricePerKg: 30,
    quantityKg: 10,
    deliveryFee: 0,
    lowStockKg: 12,
    harvestDate: '2026-01-01',
  };
  const bulk = (rows) =>
    request('listings/bulk', { cookie: seller, method: 'POST', data: { rows } });
  const Listing = require('../src/models/Listing');
  assert.equal((await bulk([row, { ...row, quantityKg: -1 }])).status, 400);
  assert.equal(await Listing.countDocuments({ crop }), 0);
  const created = await bulk([row, { ...row, availableFrom: '2099-01-01T00:00:00.000Z' }]);
  assert.equal(created.status, 201, await created.text());
  const rows = await Listing.find({ crop }).sort({ availableFrom: 1 });
  assert.equal(rows.length, 2);
  const [item, later] = rows;
  const path = 'listings/' + item.id;
  const edit = (data) => request(path, { cookie: seller, method: 'PUT', data });
  const buy = (listingId) =>
    request('orders', {
      method: 'POST',
      cookie: buyer,
      headers: { 'Idempotency-Key': listingId + 'test' },
      data: {
        listingId,
        expectedPrice: 30,
        expectedDeliveryFee: 0,
        quantityKg: 2,
        deliveryAddress: {
          street: 'Test Road',
          district: 'Pune',
          state: 'Maharashtra',
          pincode: '411001',
          contactPhone: '9123456780',
        },
      },
    });
  assert.equal((await request('listings/' + later.id)).status, 404);
  assert.equal((await buy(later.id)).status, 409);
  assert.equal((await edit({ paused: true, revision: item.__v })).status, 200);
  assert.equal((await buy(item.id)).status, 409);
  assert.equal((await edit({ paused: false, revision: item.__v })).status, 409);
  assert.equal((await edit({ paused: false })).status, 200);
  const decide = (target, action, cookie = admin) =>
    request('desk/' + target, {
      method: 'PATCH',
      cookie,
      data: { action, reason: 'Fixture review' },
    });
  assert.equal((await decide(path, 'hide', seller)).status, 403);
  assert.equal((await decide(path, 'hide')).status, 200);
  assert.equal((await buy(item.id)).status, 409);
  assert.equal((await decide(path, 'publish')).status, 200);
  const owner = 'farmers/' + item.farmerId;
  assert.equal((await decide(owner, 'suspend')).status, 200);
  try {
    assert.equal((await request(path)).status, 404);
    assert.equal((await buy(item.id)).status, 409);
  } finally {
    assert.equal((await decide(owner, 'restore')).status, 200);
  }
  assert.equal((await request('auth/me', { cookie: seller })).status, 401);
  const version = (await Listing.findById(item.id)).__v;
  const purchase = await buy(item.id);
  assert.equal(purchase.status, 201, await purchase.clone().text());
  const cookie = await login('9876543211');
  assert.equal(
    (await request(path, { cookie, method: 'PUT', data: { revision: version, quantityKg: 10 } }))
      .status,
    409,
  );
  const { order } = await purchase.json();
  const target = 'orders/' + order._id;
  for (const status of ['confirmed', 'in_transit', 'delivered']) {
    assert.equal(
      (await request(target + '/status', { cookie, method: 'PATCH', data: { status } })).status,
      200,
    );
  }
  assert.equal((await decide(target, 'paid')).status, 200);
  assert.equal((await decide(target, 'paid')).status, 409);
  const dispute = (who) =>
    request('desk/' + target + '/dispute', {
      method: 'POST',
      cookie: who,
      data: { reason: 'Review delivery please' },
    });
  const other = await login('9876543210');
  assert.equal((await dispute(other)).status, 409);
  assert.equal((await dispute(buyer)).status, 200);
  assert.equal((await dispute(cookie)).status, 409);
  assert.equal((await decide(target, 'resolve')).status, 200);
  const report = async (who) =>
    (await (await request('desk/report?from=2020-01-01', { cookie: who })).json()).rows.find(
      (x) => x.id === order._id,
    );
  assert.ok((await report(cookie)).paidAt);
  assert.equal(await report(other), undefined);
  const history = await (
    await request('desk/queue/audit?q=' + order._id, { cookie: admin })
  ).json();
  assert.deepEqual(
    history.rows.map((x) => x.action),
    ['resolve', 'paid'],
  );
});
async function administrator() {
  const response = await request('auth/login', {
    method: 'POST',
    data: { phone: '9999999999', password: 'admin123' },
  });
  assert.equal(response.status, 200);
  return response.headers.get('set-cookie').split(';')[0];
}
test('Dashboard data requires the correct role and valid dates', async () => {
  const cookie = await login('9876543210');
  assert.equal((await request('desk/queue/farmers', { cookie })).status, 403);
  assert.equal((await request('desk/report?from=2026-02-30', { cookie })).status, 400);
  assert.equal((await request('desk/report', { cookie: await login('9123456780') })).status, 403);
});

test('District feed converts quintals, deduplicates imports and separates stale prices', async () => {
  const { sync } = require('../src/services/mandi');
  const state = 'Maharashtra',
    district = 'Pune',
    commodity = 'FixtureCrop';
  const row = {
    market: 'Fixture market',
    commodity,
    state,
    district,
    min_price: '1200',
    max_price: '2500',
    modal_price: '1500',
    arrival_date: new Date().toISOString().slice(0, 10).split('-').reverse().join('/'),
  };
  const feed = async () =>
    Response.json({
      total: 4,
      offset: 0,
      records: [
        row,
        { ...row, modal_price: '1900' },
        { ...row, modal_price: '4000' },
        { ...row, district: 'Nashik' },
      ],
    });
  for (let i = 0; i < 2; i++) assert.equal(await sync(state, district, 'fake', feed), 1);
  await assert.rejects(
    sync(state, district, 'fake', async () => Response.json({ total: 1, records: [] })),
  );
  const offsets = [];
  const national = await require('../src/services/syncDistricts')(
    'fake',
    '--active',
    undefined,
    async (url) => {
      assert.equal(url.searchParams.has('filters[district]'), false);
      const offset = Number(url.searchParams.get('offset'));
      offsets.push(offset);
      return Response.json({
        total: 2,
        offset,
        records: [{ ...row, modal_price: offset ? '1900' : '1500' }],
      });
    },
  );
  assert.deepEqual(offsets, [0, 1]);
  assert.equal(national.updated, 1);
  assert.equal(national.failures, 0);
  const path = 'price-trends?crop=' + commodity + '&district=Pune&state=';
  const result = await (await request(path + state)).json();
  assert.equal(result.trends.length, 1);
  assert.equal(result.mandi.observations, 2);
  const publicReport = await (await request('price-trends/board')).json();
  const price = publicReport.rows.find((r) => r.crop === commodity);
  assert.equal(price.price, 17);
  assert.deepEqual(price.markets, ['Fixture market']);
  assert.ok(
    (await (await request('price-trends/centres')).json()).some(
      (c) => c.district === 'Pune' && c.markets.includes('Fixture market'),
    ),
  );
  assert.equal((await request('price-trends/board?city=Unknown')).status, 400);
  assert.deepEqual((await (await request('price-trends/board?city=Delhi')).json()).rows, []);
  assert.equal(
    (await (await request('price-trends/board?city=Pimpri-Chinchwad')).json()).rows.find(
      (r) => r.crop === commodity,
    ).price,
    17,
  );
  assert.equal(price.min, 12);
  assert.equal(price.max, 25);
  assert.equal(price.modalPrices, undefined);
  assert.equal(result.benchmarkPrice, 17);
  assert.equal(result.trends[0].minPrice, 12);
  assert.equal((await (await request(path + 'Punjab')).json()).mandi, null);
  const seller = await login('9876543210');
  const { listing } = await (
    await request('listings', {
      method: 'POST',
      cookie: seller,
      data: {
        crop: commodity,
        pricePerKg: 18,
        quantityKg: 3,
        harvestDate: '2026-01-01',
        district,
        state,
      },
    })
  ).json();
  const board = await (await request('price-trends/board?ids=' + listing._id)).json();
  assert.equal(board[listing._id].price, 17);
  const { order } = await (
    await request('orders', {
      method: 'POST',
      cookie: await login('9123456780'),
      headers: { 'Idempotency-Key': listing._id },
      data: {
        listingId: listing._id,
        quantityKg: 1,
        expectedPrice: 18,
        deliveryAddress: {
          street: 'Test Road',
          district,
          state,
          pincode: '411001',
          contactPhone: '9123456780',
        },
      },
    })
  ).json();
  assert.equal(order.origin.mandiPrice, 17);
  assert.equal(order.origin.district, district);
  assert.equal(order.totalPaise, 1800);
  const History = require('../src/models/PriceHistory');
  await History.updateOne(
    { crop: commodity },
    { $set: { date: new Date(Date.now() - 10 * 86400000) } },
  );
  const stale = await (await request(path + state)).json();
  assert.equal(stale.mandi.stale, true);
  assert.notEqual(stale.benchmarkPrice, 17);
  await History.deleteMany({ crop: commodity });
});

test('Online checkout verifies amount, owner, signatures, retry, cancellation and refunds', async (t) => {
  const seller = await login('9876543210'),
    buyer = await login('9123456780'),
    other = await login('9123456781');
  const fixture = {
    RAZORPAY_MODE: 'test',
    RAZORPAY_KEY_ID: 'rzp_test_fixture',
    RAZORPAY_KEY_SECRET: 'fixture-key',
    RAZORPAY_WEBHOOK_SECRET: 'fixture-hook',
  };
  const old = { ...process.env };
  t.after(() => {
    for (const k in fixture) {
      if (old[k]) process.env[k] = old[k];
      else delete process.env[k];
    }
  });
  delete process.env.RAZORPAY_MODE;
  const { listing } = await (
    await request('listings', {
      cookie: seller,
      method: 'POST',
      data: {
        crop: 'Onion',
        quantityKg: 20,
        pricePerKg: 21.25,
        deliveryFee: 5,
        harvestDate: '2026-01-02',
      },
    })
  ).json();
  const post = (path, cookie, data, headers) =>
    request(path, { cookie, method: 'POST', data, headers });
  const create = (key) =>
    post(
      'orders',
      buyer,
      {
        paymentMethod: 'Razorpay',
        listingId: listing._id,
        quantityKg: 2,
        expectedPrice: 21.25,
        expectedDeliveryFee: 5,
        deliveryAddress: {
          street: 'Test Road',
          district: 'Pune',
          state: 'Maharashtra',
          pincode: '411001',
          contactPhone: '9123456780',
        },
      },
      { 'Idempotency-Key': listing._id + key },
    );
  assert.equal((await create('one')).status, 503);
  Object.assign(process.env, fixture);
  const real = global.fetch;
  let created = 0,
    refunds = 0,
    items = [],
    refunded = [];
  const gatewayId = 'order_' + listing._id;
  const payment = {
    id: 'pay_' + listing._id,
    amount: 4750,
    currency: 'INR',
    order_id: gatewayId,
    captured: true,
    status: 'captured',
  };
  t.mock.method(global, 'fetch', async (url, args) => {
    if (!url.startsWith('https://api.razorpay.com/')) return real(url, args);
    if (url.endsWith('/orders')) {
      created++;
      return Response.json({ ...JSON.parse(args.body), id: gatewayId });
    }
    if (url.endsWith('/payments')) return Response.json({ items });
    if (url.endsWith('/refunds')) return Response.json({ items: refunded });
    if (url.endsWith('/refund')) {
      refunds++;
      assert.equal(args.headers['X-Refund-Idempotency'], order._id);
      refunded = [
        {
          id: 'rfnd_fixture',
          amount: 4750,
          currency: 'INR',
          payment_id: payment.id,
          status: 'pending',
        },
      ];
      return Response.json(refunded[0]);
    }
    throw Error('Unexpected endpoint');
  });
  const { order } = await (await create('one')).json();
  const pay = 'payments/' + order._id + '/';
  assert.equal((await post(pay + 'start', other)).status, 404);
  for (let i = 0; i < 2; i++)
    assert.equal((await (await post(pay + 'start', buyer)).json()).checkout.amount, 4750);
  assert.equal(created, 1);
  const confirm = () =>
    request('orders/' + order._id + '/status', {
      method: 'PATCH',
      cookie: seller,
      data: { status: 'confirmed' },
    });
  assert.equal((await confirm()).status, 409);
  const sign = (text, key) =>
    require('node:crypto').createHmac('sha256', key).update(text).digest('hex');
  const verify = (sig) =>
    post(pay + 'verify', buyer, { razorpay_payment_id: payment.id, razorpay_signature: sig });
  assert.equal((await verify('invalid')).status, 400);
  const sig = sign(gatewayId + '|' + payment.id, fixture.RAZORPAY_KEY_SECRET);
  for (const invalid of [
    { amount: 1 },
    { captured: false, status: 'failed' },
    { currency: 'USD' },
    { order_id: 'order_wrong' },
  ]) {
    items = [{ ...payment, ...invalid }];
    assert.equal((await (await verify(sig)).json()).status, 'pending');
  }
  items = [payment];
  const hook = { payload: { payment: { entity: payment } } };
  const webhook = (signature) =>
    post('payments/webhook', null, hook, { 'x-razorpay-signature': signature });
  assert.equal((await webhook('invalid')).status, 400);
  for (let i = 0; i < 2; i++)
    assert.equal(
      (await webhook(sign(JSON.stringify(hook), fixture.RAZORPAY_WEBHOOK_SECRET))).status,
      200,
    );
  assert.equal((await (await verify(sig)).json()).status, 'paid');
  assert.equal((await confirm()).status, 200);
  assert.equal((await post('orders/' + order._id + '/cancel', buyer)).status, 200);
  assert.equal(refunds, 1);
  refunded[0].status = 'processed';
  assert.equal((await (await post(pay + 'sync', buyer)).json()).refund, 'received');
  assert.equal(refunds, 1);
  const saved = await require('../src/models/Order').findById(order._id);
  assert.equal(saved.timeline.filter((x) => x.note === 'Payment captured.').length, 1);
  const { expire } = require('../src/services/paymentRecovery');
  const pending = await (await create('two')).json();
  const id = pending.order._id;
  assert.equal(await expire(id, new Date(0)), false);
  const cutoff = new Date(Date.now() + 1000);
  const results = await Promise.all([expire(id, cutoff), expire(id, cutoff)]);
  assert.deepEqual(results.sort(), [false, true]);
  assert.equal((await require('../src/models/Listing').findById(listing._id)).quantityKg, 20);
  const late = await require('../src/models/Order').findByIdAndUpdate(
    id,
    { gatewayOrder: gatewayId + 'late' },
    { returnDocument: 'after' },
  );
  const latePayment = { ...payment, id: payment.id + 'late', order_id: late.gatewayOrder };
  const recovered = await require('../src/services/payments').reconcile(late, async (path) => {
    if (path.endsWith('/payments')) return { items: [latePayment] };
    if (path.endsWith('/refunds')) return { items: [] };
    assert.equal(path, 'payments/' + latePayment.id + '/refund');
    return {
      id: 'rfnd_late',
      currency: 'INR',
      amount: 4750,
      payment_id: latePayment.id,
      status: 'processed',
    };
  });
  assert.equal(recovered.status, 'cancelled');
  assert.equal(recovered.refund.status, 'received');
});

test('Concurrent buyer and farmer registrations cannot claim the same credentials', async () => {
  const id = String(Date.now()).slice(-9);
  const results = await Promise.all(
    ['farmer', 'buyer'].map((role) =>
      request('auth/register', {
        method: 'POST',
        data: {
          role,
          username: 'signup_' + id,
          phone: '9' + id,
          name: 'Signup Test',
          password: 'ReviewPass123',
        },
      }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test('Readiness, public board and index coverage', async () => {
  const ready = await request('ready');
  assert.equal(ready.status, 200);
  assert.ok(ready.headers.get('x-request-id'));
  const { listings } = await (await request('listings?limit=1')).json();
  const id = listings[0]._id;
  const board = await request('price-trends/board?ids=' + id);
  assert.equal(board.status, 200);
  assert.equal(Object.keys(await board.json())[0], id);
  assert.equal((await request('price-trends/board?ids=bad')).status, 400);
  const indexes = await require('../src/models/Listing').collection.indexes();
  assert.ok(indexes.some((i) => i.key['location.geo'] === '2dsphere'));
  assert.ok(indexes.some((i) => i.key.status && i.key.harvestDate));
});

test('Gateway environment boundaries and signature checks fail closed', () => {
  const { enabled, validSignature } = require('../src/services/payments');
  const before = { ...process.env };
  try {
    Object.assign(process.env, {
      NODE_ENV: 'production',
      APP_ENV: 'production',
      VERCEL_ENV: 'production',
      RAZORPAY_MODE: 'test',
      RAZORPAY_KEY_ID: 'rzp_test_fixture',
      RAZORPAY_KEY_SECRET: 'fixture',
      RAZORPAY_WEBHOOK_SECRET: 'separate',
    });
    assert.equal(enabled(), false);
    process.env.APP_ENV = 'staging';
    assert.equal(enabled(), true);
    process.env.RAZORPAY_MODE = 'live';
    process.env.RAZORPAY_KEY_ID = 'rzp_live_fixture';
    assert.equal(enabled(), false);
    assert.equal(validSignature('input', [], 'test'), false);
  } finally {
    for (const k of [
      'NODE_ENV',
      'APP_ENV',
      'VERCEL_ENV',
      'RAZORPAY_MODE',
      'RAZORPAY_KEY_ID',
      'RAZORPAY_KEY_SECRET',
      'RAZORPAY_WEBHOOK_SECRET',
    ]) {
      if (before[k] === undefined) delete process.env[k];
      else process.env[k] = before[k];
    }
  }
});

test('Scheduled jobs require the server secret and skip unconfigured providers', async () => {
  const saved = { ...process.env };
  process.env.RAZORPAY_MODE = '';
  process.env.DATA_GOV_IN_API_KEY = '';
  const secret = 'disabled-provider-test-fixture-only';
  try {
    process.env.CRON_SECRET = secret;
    for (const job of ['mandi', 'payments']) {
      const path = 'jobs/' + job;
      assert.equal((await request(path)).status, 401);
      assert.equal(
        (await request(path, { headers: { Authorization: 'Bearer ' + secret.slice(1) + 'X' } }))
          .status,
        401,
      );
      const response = await request(path, { headers: { Authorization: 'Bearer ' + secret } });
      assert.equal(response.status, 200);
      assert.equal((await response.json()).skipped, true);
    }
  } finally {
    for (const key of ['CRON_SECRET', 'RAZORPAY_MODE', 'DATA_GOV_IN_API_KEY']) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
});

test('Demo inventory is additive, rejects real payments and releases stock on cancellation', async () => {
  const seed = require('../src/seed/demoCatalogue');
  const Listing = mongoose.model('Listing');
  const buyer = await login('9123456781');
  assert.deepEqual(await seed(), { Farmer: 14, Listing: 28 });
  const demo = await Listing.findOne({ demo: true });
  const real = await Listing.findOne({
    demo: { $ne: true },
    status: 'available',
    quantityKg: { $gte: 1 },
  });
  const line = (l) => ({
    listingId: String(l._id),
    quantityKg: 1,
    expectedPrice: l.pricePerKg,
    expectedDeliveryFee: l.deliveryFee ?? null,
  });
  const checkout = (paymentMethod, rows = [demo]) =>
    request('orders/checkout', {
      cookie: buyer,
      method: 'POST',
      headers: { 'Idempotency-Key': String(demo._id) },
      data: {
        paymentMethod,
        items: rows.map(line),
        deliveryAddress: {
          street: 'Test Road',
          district: 'Pune',
          state: 'Maharashtra',
          contactPhone: '0000000000',
          pincode: '411001',
        },
      },
    });
  assert.equal((await checkout('Cash on Delivery')).status, 409);
  assert.equal((await checkout('Demo checkout', [demo, real])).status, 409);
  const result = await checkout('Demo checkout');
  assert.equal(result.status, 201);
  const { order } = await result.json();
  const administratorSession = await request('auth/login', {
    method: 'POST',
    data: { identifier: '9999999999', password: 'admin123' },
  });
  const adminCookie = administratorSession.headers.get('set-cookie').split(';')[0];
  for (const [kind, id] of [
    ['listings', demo._id],
    ['orders', order._id],
  ]) {
    const queue = await request('desk/queue/' + kind + '?q=' + id, { cookie: adminCookie });
    assert.equal(queue.status, 200);
    assert.equal((await queue.json()).total, 0);
  }
  assert.deepEqual(await seed(), { Farmer: 0, Listing: 0 });
  assert.equal((await Listing.findById(demo._id)).quantityKg, demo.quantityKg - 1);
  assert.equal(
    (await request('orders/' + order._id + '/cancel', { method: 'POST', cookie: buyer })).status,
    200,
  );
  assert.equal((await Listing.findById(demo._id)).quantityKg, demo.quantityKg);
  await Listing.deleteMany({ demo: true });
  await mongoose.model('Farmer').deleteMany({ demo: true });
});
