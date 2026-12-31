// Start an isolated single-node replica set. Never seed a caller-supplied URI.
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { once } = require('node:events');
const { MongoClient } = require('mongoose').mongo;
const { gzipSync } = require('node:zlib');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
function run(program, args, env) {
  const child = spawn(program, args, { cwd: root, env, stdio: 'inherit' });
  return once(child, 'exit').then(([code]) =>
    assert.equal(code, 0, program + ' ' + args.join(' ') + ' failed'),
  );
}
async function verify() {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'kisan-verify-'));
  const local = '127.0.0.1';
  const probe = net.createServer().listen(0, local);
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  const dest = path.join(folder, 'client');
  const host = local + ':' + port;
  const uri = 'mongodb://' + host + '/kisan_test';
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    MONGO_URI: uri + '?replicaSet=kisanVerify',
    CLIENT_URL: 'http://127.0.0.1',
    VERCEL: '',
    VITE_API_URL: '',
    RAZORPAY_MODE: '',
    ADMIN_IDS: '',
    DATA_GOV_IN_API_KEY: '',
    ALLOW_DEMO_RESET: 'yes',
  };
  const db = spawn('mongod', [
    '--bind_ip',
    local,
    '--port',
    String(port),
    '--dbpath',
    folder,
    '--replSet',
    'kisanVerify',
    '--logpath',
    path.join(folder, 'mongo.log'),
  ]);
  const closed = once(db, 'close');
  const admin = new MongoClient(uri + '?directConnection=true', {
    serverSelectionTimeoutMS: 15000,
  });
  try {
    await Promise.race([
      admin.connect(),
      closed.then(() => {
        throw Error('Temporary database failed to start');
      }),
    ]);
    await admin
      .db('admin')
      .command({ replSetInitiate: { _id: 'kisanVerify', members: [{ _id: 0, host }] } });
    await admin.close();
    await run('npm', ['run', 'seed'], env);
    // The preflight is offline, and runs only with sentinel values.
    await run(process.execPath, ['scripts/preflight.cjs'], {
      ...env,
      APP_ENV: 'staging',
      NODE_ENV: 'production',
      MONGO_URI: 'mongodb+srv://fixture.invalid/staging',
      CLIENT_URL: 'https://preview.example.invalid',
      ALLOW_DEMO_RESET: '',
      RAZORPAY_MODE: 'test',
      RAZORPAY_KEY_ID: 'rzp_test_fixture',
      RAZORPAY_KEY_SECRET: 'fixture',
      RAZORPAY_WEBHOOK_SECRET: 'fixture-hook',
      DATA_GOV_IN_API_KEY: 'fixture',
      ADMIN_IDS: '000000000000000000000001',
    });
    await run('npm', ['test'], env);
    await run(process.execPath, ['scripts/payment-sandbox-smoke.cjs'], {
      ...env,
      NODE_ENV: 'production',
      APP_ENV: 'production',
      VERCEL: '1',
      VERCEL_ENV: 'production',
      CLIENT_URL: 'https://example.invalid',
    });
    await run(process.execPath, ['scripts/production-smoke.cjs'], {
      ...env,
      NODE_ENV: 'production',
      APP_ENV: 'staging',
      VERCEL: '1',
      VERCEL_ENV: 'preview',
      ALLOW_DEMO_RESET: '',
      CLIENT_URL: 'https://preview.example.invalid',
    });
    await run('npm', ['--prefix', 'client', 'run', 'build', '--', '--outDir', dest], {
      ...env,
      NODE_ENV: 'production',
    });
    const html = await fs.readFile(path.join(dest, 'index.html'), 'utf8');
    const scripts = [...html.matchAll(/(?:href|src)="\/(assets\/[^"]+\.js)"/g)];
    assert.ok(scripts.length);
    let bytes = 0;
    for (const [, file] of scripts)
      bytes += gzipSync(await fs.readFile(path.join(dest, file))).length;
    console.log('Initial JS (gzip):', bytes, 'bytes');
    assert.ok(bytes < 150000, 'Initial JavaScript budget exceeded');
    await run(process.execPath, ['scripts/browser.cjs', dest], env);
  } finally {
    await admin.close();
    if (db.pid && db.exitCode === null) db.kill('SIGTERM');
    await closed;
    await fs.rm(folder, { recursive: true, force: true });
  }
}
verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
