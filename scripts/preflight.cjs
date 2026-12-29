// Offline validation only. Never print URLs, credentials, account IDs or secrets.
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../server/.env') });
const e = process.env;
const errors = [];
function check(condition, field) {
  if (!condition) errors.push(field);
}
check(e.NODE_ENV === 'production', 'NODE_ENV must be production');
check(['staging', 'production'].includes(e.APP_ENV), 'APP_ENV must identify staging or production');
check(!e.ALLOW_DEMO_RESET, 'Unset ALLOW_DEMO_RESET');
check(
  /^mongodb(\+srv)?:\/\//.test(e.MONGO_URI || '') &&
    !/(localhost|127\.0\.0\.1|kisan_demo|kisan_test)/.test(e.MONGO_URI),
  'Use a dedicated hosted MONGO_URI',
);
check(
  (e.CLIENT_URL || '').split(',').every((s) => {
    try {
      const url = new URL(s.trim());
      return url.protocol === 'https:' && url.origin === s.trim();
    } catch {
      return false;
    }
  }),
  'Use exact HTTPS origins in CLIENT_URL',
);
check(
  !e.ADMIN_IDS || e.ADMIN_IDS.split(',').every((id) => /^[a-f0-9]{24}$/i.test(id.trim())),
  'ADMIN_IDS must contain MongoDB IDs',
);
if (!e.ADMIN_IDS) console.warn('Administrator access disabled');
if (e.RAZORPAY_MODE) {
  const mode = e.APP_ENV === 'staging' ? 'test' : 'live';
  check(
    e.RAZORPAY_MODE === mode && e.RAZORPAY_KEY_ID?.startsWith('rzp_' + mode + '_'),
    'Razorpay key or mode does not match environment',
  );
  check(
    e.RAZORPAY_KEY_SECRET &&
      e.RAZORPAY_WEBHOOK_SECRET &&
      e.RAZORPAY_WEBHOOK_SECRET !== e.RAZORPAY_KEY_SECRET,
    'Configure distinct Razorpay secrets',
  );
} else console.warn('Online payments disabled');
if (!e.DATA_GOV_IN_API_KEY) console.warn('Mandi import disabled');
if (errors.length) {
  errors.forEach((m) => console.error(m));
  process.exitCode = 1;
} else
  console.log(
    'Offline configuration checks passed. Verify connectivity and provider onboarding separately.',
  );
