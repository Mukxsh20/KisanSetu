const router = require('express').Router();
const { timingSafeEqual } = require('node:crypto');
const syncDistricts = require('../services/syncDistricts');
const { recover } = require('../services/paymentRecovery');
const { enabled } = require('../services/payments');
router.use((req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return res.sendStatus(503);
  const expected = Buffer.from('Bearer ' + secret);
  const actual = Buffer.from(req.get('authorization') || '');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return res.sendStatus(401);
  if (req.method !== 'GET') return res.sendStatus(405);
  next();
});
router.get('/mandi', async (req, res, next) => {
  try {
    if (!process.env.DATA_GOV_IN_API_KEY) return res.json({ skipped: true });
    const result = await syncDistricts(process.env.DATA_GOV_IN_API_KEY);
    res.status(result.failures ? 502 : 200).json(result);
  } catch (e) {
    next(e);
  }
});
router.get('/payments', async (req, res, next) => {
  try {
    if (!enabled()) return res.json({ skipped: true });
    const result = await recover();
    res.status(result.errors ? 502 : 200).json(result);
  } catch (e) {
    next(e);
  }
});
module.exports = router;
