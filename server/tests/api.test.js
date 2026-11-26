const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const mongoose = require('mongoose');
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

test('POST /api/auth/login allows Demo Farmer login and returns JWT', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'password123' }),
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.success, true);
  assert.strictEqual(data.user.role, 'farmer');
  assert.ok(data.token);
});

test('POST /api/auth/login allows Demo Buyer login and returns JWT', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9123456780', password: 'password123' }),
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.success, true);
  assert.strictEqual(data.user.role, 'buyer');
  assert.ok(data.token);
});

test('POST /api/auth/login rejects invalid credentials', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

test('GET /api/price-trends returns historical time-series for Recharts', async () => {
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9123456780', password: 'password123' }),
  });
  const { token } = await loginRes.json();

  const res = await fetch(`${baseUrl}/api/admin/farmers/pending`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(res.status, 403);
});

test('Admin flow: view pending farmers and verify farmer KYC', async () => {
  // Login as admin
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9999999999', password: 'admin123' }),
  });
  const { token: adminToken } = await loginRes.json();

  // Get pending farmers
  const pendingRes = await fetch(`${baseUrl}/api/admin/farmers/pending`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const pendingData = await pendingRes.json();
  assert.strictEqual(pendingRes.status, 200);
  assert.ok(pendingData.farmers.length > 0);

  const targetFarmer = pendingData.farmers[0];

  // Verify farmer
  const verifyRes = await fetch(`${baseUrl}/api/admin/farmers/${targetFarmer._id}/verify`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ verified: true, note: 'Approved in test suite' }),
  });
  const verifyData = await verifyRes.json();
  assert.strictEqual(verifyRes.status, 200);
  assert.strictEqual(verifyData.farmer.verified, true);
});
