const assert = require('node:assert/strict');
const path = require('node:path');
const express = require('express');
const { once } = require('node:events');
const { chromium } = require('playwright-core');
const mongoose = require(require.resolve('mongoose', { paths: [path.resolve('server')] }));
async function check() {
  const app = express();
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = (process.env.CLIENT_URL = 'http://127.0.0.1:' + server.address().port);
  let browser;
  try {
    await require('../server/src/config/db').connectDB(process.env.MONGO_URI);
    const dest = process.argv[2];
    app.use(express.static(dest));
    const api = require('../server/src/index').app;
    app.use((req, res, next) => (/^\/(api|uploads)\//.test(req.path) ? api(req, res) : next()));
    app.get('*', (_, res) => res.sendFile(path.resolve(dest, 'index.html')));
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(8000);
    await page.route('**/*', (r) =>
      r
        .request()
        .url()
        .startsWith(base + '/')
        ? r.continue()
        : r.abort(),
    );
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const click = (name) =>
      page.getByText(name, { exact: true }).filter({ visible: true }).first().click();
    const requests = [];
    page.on('request', (r) => {
      const path = new URL(r.url()).pathname;
      if (path.startsWith('/api/')) requests.push(path);
    });
    async function shoppingCheck(name) {
      await page.waitForLoadState('networkidle');
      if (name === 'product') assert.ok(!requests.includes('/api/price-trends'));
      if (name === 'addresses') assert.ok(!requests.includes('/api/shopping/quote'));
      if (name === 'wishlist')
        assert.equal(requests.filter((r) => r === '/api/shopping/quote').length, 1);
      console.log(name, requests.splice(0));
      for (const width of [320, 768, 1440, 375]) {
        await page.setViewportSize({ width, height: 812 });
        assert.ok(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
          name + ' overflow at ' + width,
        );
        if (['basket', 'payment', 'checkout'].includes(name))
          assert.equal(await page.locator('.checkoutAction button:visible').count(), 1);
        if (name === 'product')
          assert.equal(await page.locator('.purchaseActions button:visible').count(), 2);
      }
      if (process.env.SHOP_PREVIEW_DIR)
        await page.screenshot({ path: path.join(process.env.SHOP_PREVIEW_DIR, name + '.png') });
    }
    async function dashboardCheck(role) {
      await page.waitForLoadState('networkidle');
      const paths = requests.splice(0).filter((p) => !p.startsWith('/api/auth/'));
      console.log(role, paths);
      assert.deepEqual(paths, [
        {
          farmer: '/api/listings/farmer/mine',
          buyer: '/api/orders/mine',
          admin: '/api/admin/stats',
        }[role],
      ]);
      for (const width of [320, 375, 768, 1440]) {
        await page.setViewportSize({ width, height: 850 });
        assert.equal(
          await page.locator('.basket:visible, .bottom a[href="/basket"]:visible').count(),
          role === 'buyer' ? 1 : 0,
        );
        if (width === 375 && process.env.DASHBOARD_PREVIEW_DIR)
          await page.screenshot({
            path: path.join(process.env.DASHBOARD_PREVIEW_DIR, role + '.png'),
          });
        assert.ok(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
          role + ' overflow at ' + width,
        );
      }
    }
    async function audit(name) {
      await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
      const results = await page.evaluate(async () => {
        const { violations } = await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        });
        return violations.map((v) => [
          v.id,
          v.impact,
          v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
        ]);
      });
      console.log('Accessibility', name, JSON.stringify(results));
      errors.push(...results.filter((v) => ['critical', 'serious'].includes(v[1])));
      assert.ok(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        name + ' overflow',
      );
    }
    await page.goto(base + '/');
    await page.locator('#rates tbody tr').first().waitFor();
    await audit('home');
    const rates = page.locator('.rateLocation select');
    await rates.selectOption('Delhi');
    await page
      .locator('#rates')
      .getByText(/No official rates available for Delhi/)
      .waitFor();
    await rates.selectOption('Pune');
    await page.goto(base + '/checkout?items=demo');
    await click('Create an account');
    await click('Sign In');
    await page.waitForURL('**/login');
    assert.equal(
      await page.evaluate(() => history.state.usr.from.pathname),
      '/checkout?items=demo',
    );
    await page.goto(base + '/register');
    await click('Buy produce');
    for (const [field, value] of Object.entries({
      username: 'test_buyer_ui',
      name: 'Review Buyer',
      phone: '9111234567',
      password: 'ReviewPass123',
      village: 'Pune',
    }))
      await page.fill('#' + field, value);
    await audit('registration');
    await page.click('form button[type=submit]');
    await page.waitForURL('**/buyer/dashboard');
    await page.goto(base + '/listings?search=Apple');
    await page.locator('.product').first().waitFor();
    await audit('marketplace');
    for (const width of [320, 390, 768, 1024, 1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(
        await page.locator('.basket:visible, .bottom a[href="/basket"]:visible').count(),
        1,
      );
      assert.equal(await page.locator('.place:visible').count(), 1);
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    const radius = page.locator('.finderControls select');
    const city = async (name) => {
      await page.locator('.market .place').click();
      await page.locator('dialog select').first().selectOption(name);
    };
    const searchArea = async (action, km) => {
      const response = page.waitForResponse((r) => {
        const url = new URL(r.url());
        return (
          url.pathname === '/api/listings' &&
          url.searchParams.get('maxDistanceKm') === km &&
          !!url.searchParams.get('near') === !!km
        );
      });
      await action();
      assert.equal((await response).status(), 200);
    };
    await searchArea(() => city('Delhi'), '100');
    await searchArea(() => radius.selectOption('10'), '10');
    await page.locator('.centresToggle').click();
    assert.equal(await page.locator('.centreGrid button').count(), 1);
    assert.match(await page.locator('.centreGrid').innerText(), /Delhi/);
    await page.route('https://router.project-osrm.org/**', (r) =>
      r.fulfill({ json: { code: 'Ok', distances: [[12800]], durations: [[1660]] } }),
    );
    await click('Compare road times');
    await page
      .locator('.routeEstimate')
      .filter({ hasText: /12.8 km by road · 28 min drive · Arrival/ })
      .waitFor();
    await audit('road comparison');
    await page.route('https://router.project-osrm.org/**', (r) => r.abort());
    await searchArea(() => city('Pune'), '100');
    await click('Compare road times');
    await page.getByText(/Some routes could not be loaded/).waitFor();
    assert.equal(await page.getByText(/0 min drive/).count(), 0);
    // Pan India was already loaded. A warm cache should not issue a second request.
    await radius.selectOption('all');
    await page.waitForURL(/radius=all/);
    assert.equal(await radius.inputValue(), 'all');
    await page.getByLabel('map view', { exact: true }).click();
    await page.locator('.map .marketPin').first().waitFor();
    assert.equal(await page.locator('.map .leaflet-overlay-pane path').count(), 0);
    await page.getByLabel('grid view', { exact: true }).click();
    await page.locator('.product').first().waitFor();
    await page.locator('.market .place').click();
    await click('Clear location');
    requests.length = 0;
    await page.locator('.product').first().click();
    await page.locator('.buy').waitFor();
    await shoppingCheck('product');
    await audit('product detail');
    await click('Mandi price history');
    await page.locator('.priceGraph svg[role="img"] circle').waitFor();
    const dates = page.getByRole('slider', { name: 'Price report date' });
    if (await dates.count()) {
      await dates.press('Home');
      assert.equal(await dates.inputValue(), '0');
      await dates.press('End');
      assert.equal(await dates.inputValue(), await dates.getAttribute('max'));
    }
    await shoppingCheck('history');
    await click('Similar produce');
    await page.waitForLoadState('networkidle');
    await click('Buy now');
    await page.waitForURL('**/checkout?buy=*');
    await click('Add address');
    await page.getByLabel('Save to address book').uncheck();
    await page.fill('input[name=street]', 'Temporary Road');
    await page.fill('input[name=pincode]', '411001');
    await click('Use this address');
    await click('Continue to payment');
    await page.getByText(/Temporary Road/).waitFor();
    await click('Back to produce');
    await page.locator('.buy').waitFor();
    await page.locator('.buy .heart').click();
    await page.locator('.buy .heart[aria-pressed=true]').waitFor();
    requests.length = 0;
    await page.goto(base + '/wishlist');
    await page.locator('.shopItem').first().waitFor();
    await shoppingCheck('wishlist');
    await audit('wishlist');
    await click('Add to basket');
    await page.waitForURL('**/basket');
    await page.waitForSelector('.shopItem');
    await shoppingCheck('basket');
    await audit('basket');
    await page.locator('.stepper button').last().click();
    await page.locator('.stepper button:not([disabled])').first().waitFor();
    await page.locator('.shop-basket a[href="/wishlist"]').click();
    await page.getByText('In basket · 2 kg').waitFor();
    assert.equal(await page.getByText('Add to basket', { exact: true }).count(), 0);
    await page.locator('.bottom a[href="/basket"]').click();
    await page.waitForSelector('.stepper input');
    assert.equal(await page.locator('.stepper input').inputValue(), '2');
    await click('Checkout');
    await click('Add address');
    assert.equal(await page.getByText(/Temporary Road/).count(), 0);
    await shoppingCheck('address');
    await audit('address dialog');
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({ state: 'hidden' });
    await click('Add address');
    await page.fill('input[name=street]', 'Market Road');
    await page.fill('input[name=pincode]', '411001');
    await page.locator('dialog button[type=submit]').press('Enter');
    await click('Continue to payment');
    await shoppingCheck('payment');
    await page.getByRole('button', { name: 'Edit delivery address' }).click();
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.fill('input[name=street]', 'Market Road North');
    await click('Save address');
    await click('Continue to payment');
    await page.getByText(/Market Road North/).waitFor();
    await click('Review order');
    if (await page.getByRole('checkbox').count()) await page.getByRole('checkbox').check();
    await shoppingCheck('checkout');
    await audit('checkout');
    const refreshedBasket = page.waitForResponse(
      (r) => r.url().endsWith('/api/shopping') && r.request().method() === 'GET',
    );
    await click('Place order');
    await page.getByText('Order placed', { exact: true }).waitFor();
    assert.equal((await refreshedBasket).status(), 200);
    await audit('order confirmation');
    requests.length = 0;
    await click('Track orders');
    await page.getByText('Download record', { exact: true }).first().waitFor();
    await page.setViewportSize({ width: 1440, height: 920 });
    await dashboardCheck('buyer');
    await audit('orders');
    const download = page.waitForEvent('download');
    await click('Download record');
    assert.match((await download).suggestedFilename(), /^KisanSetu-[a-f0-9]+\.html$/);
    await click('Cancel order');
    await click('Yes, cancel order');
    await page.getByText('Cancelled', { exact: true }).last().waitFor();
    requests.length = 0;
    await page.goto(base + '/addresses');
    await page.locator('.addressText').first().waitFor();
    await shoppingCheck('addresses');
    await audit('addresses');
    assert.equal(await page.locator('.addressText').count(), 1);
    await page.getByText(/Market Road North/).waitFor();
    await click('Add address');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.fill('input[name=label]', 'Office');
    await page.fill('input[name=street]', 'Office Street');
    await page.fill('input[name=pincode]', '411001');
    await page.locator('dialog button[type=submit]').click();
    await click('Make default');
    await page.locator('.book .line').first().getByText('Office', { exact: true }).waitFor();
    await page.locator('.book .line').first().getByText('Remove', { exact: true }).click();
    await page.locator('dialog button.action').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.addressText').count(), 1);
    await page.setViewportSize({ width: 1440, height: 920 });
    assert.equal(mongoose.connection.name, 'kisan_test');
    await require('../server/src/seed/demoCatalogue')();
    const sample = await mongoose.model('Listing').findOne({ demo: true });
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(base + '/listings/' + sample._id);
    await page.getByText(/Demo listing/).waitFor();
    await click('Buy now');
    await click('Continue to payment');
    await page.getByRole('radio', { name: 'Demo checkout' }).waitFor();
    assert.equal(await page.getByRole('radio').count(), 1);
    await click('Review order');
    await audit('demo checkout');
    await click('Place demo order');
    await page.getByText('Demo order placed', { exact: true }).waitFor();
    await click('Track orders');
    const demoOrder = page.locator('article').filter({ hasText: 'Test order' }).first();
    await demoOrder.waitFor();
    assert.doesNotMatch(
      await demoOrder.innerText(),
      /Estimated delivery by|Report an issue|Delivery and tracking/,
    );
    const record = page.waitForEvent('download');
    await demoOrder.getByText('Download record').click();
    const html = await require('node:fs/promises').readFile(await (await record).path(), 'utf8');
    assert.match(html, /Demo order record/);
    assert.doesNotMatch(html, /Payment · Demo checkout · pending|contact the grower/);
    await click('Cancel order');
    await click('Yes, cancel order');
    await demoOrder.getByText('Cancelled', { exact: true }).waitFor();
    await page.setViewportSize({ width: 1440, height: 920 });
    await mongoose
      .model('Admin')
      .updateOne({ phone: '9999999999' }, { $set: { email: 'owner@example.test' } });
    for (const [role, phone, password] of [
      ['farmer', '9876543210', 'password123'],
      ['admin', 'Owner@example.test', 'admin123'],
    ]) {
      requests.length = 0;
      await page.context().clearCookies();
      await page.goto(base + '/login');
      await page.fill('#username', phone);
      await page.fill('#password', password);
      await page.click('form button[type=submit]');
      await page.waitForURL('**/' + role + '/dashboard');
      await page.locator('.deskMetrics').first().waitFor();
      await dashboardCheck(role);
      await audit(role);
      await page.setViewportSize({ width: 375, height: 850 });
      const section = page.locator('.deskPicker');
      await section.selectOption(role === 'admin' ? 'farmers' : 'orders');
      await page.waitForLoadState('networkidle');
      await audit(role + ' queue');
      await page
        .locator(role === 'farmer' ? '.farmOrder' : 'input[aria-label="Search records"]')
        .first()
        .waitFor();
      assert.ok(!requests.includes('/api/desk/report'));
      assert.ok(!requests.includes('/api/admin/stats'));
      await section.selectOption(role === 'admin' ? 'sales' : 'analytics');
      await page.locator('.deskFilters input[type=date]').first().waitFor();
      await page.waitForLoadState('networkidle');
      await audit(role + ' sales');
      assert.equal(requests.filter((p) => p === '/api/desk/report').length, 1);
      const exportMenu = page.locator('.exports select').first();
      if (await exportMenu.isEnabled()) {
        const file = page.waitForEvent('download');
        await exportMenu.selectOption(role === 'admin' ? 'xlsx' : 'csv');
        assert.match((await file).suggestedFilename(), role === 'admin' ? /\.xlsx$/ : /\.csv$/);
      }
      if (role === 'admin') {
        for (const tab of ['buyers', 'orders', 'disputes', 'listings']) {
          await section.selectOption(tab);
          await page.locator('.deskRow, .deskStack .notice').first().waitFor();
          await audit('admin ' + tab);
        }
        const listing = await mongoose
          .model('Listing')
          .findOne({ archived: { $ne: true }, hidden: { $ne: true }, demo: { $ne: true } });
        await page.getByLabel('Search records').fill(String(listing._id));
        await page.getByText('1 record', { exact: true }).waitFor();
        for (const action of ['Hide listing', 'Restore listing']) {
          await page.locator('.deskRow').getByText(action, { exact: true }).click();
          await page.locator('dialog textarea').fill('Isolated dashboard test');
          await page.locator('dialog button[type=submit]').click();
          await page.locator('dialog').waitFor({ state: 'hidden' });
        }
        await section.selectOption('audit');
        await page.getByLabel('Search records').fill(String(listing._id));
        await page.getByText('Isolated dashboard test', { exact: true }).nth(1).waitFor();
        await audit('admin audit log');
      }
      if (role === 'farmer') {
        await section.selectOption('payments');
        await page.waitForLoadState('networkidle');
        await section.selectOption('feedback');
        await page.waitForLoadState('networkidle');
        assert.equal(requests.filter((p) => p === '/api/desk/report').length, 1);
      }
      await page.setViewportSize({ width: 1440, height: 920 });
    }
    const times = [];
    for (let i = 0; i < 12; i++) {
      const start = performance.now();
      const res = await fetch(base + '/api/listings?limit=12');
      assert.ok((await res.json()).listings.length);
      times.push(performance.now() - start);
    }
    console.log('Local listing API median ms:', times.sort((a, b) => a - b)[6].toFixed(1));
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.close();
    await mongoose.disconnect();
  }
}
check().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
