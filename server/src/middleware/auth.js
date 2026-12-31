const { randomBytes, createHash } = require('node:crypto');
const { parse } = require('cookie');
const mongoose = require('mongoose');
const { env } = require('../config/env');
const { getModelByRole } = require('../utils/userHelper');

const Session = mongoose.model('Session', new mongoose.Schema({
  _id: String,
  userId: mongoose.Schema.Types.ObjectId,
  role: String,
  expiresAt: { type: Date, expires: 0 },
}));

const production = env.NODE_ENV === 'production' || !!process.env.VERCEL;
const name = process.env.KISAN_TEST_RUNTIME === 'payment-test' ? '__Host-kisan-payment-test' : production ? '__Host-kisan' : 'kisan';
const options = { httpOnly: true, sameSite: 'lax', secure: production, path: '/' };
const digest = value => createHash('sha256').update(value).digest('hex');
const sessionId = req => digest(parse(req.headers.cookie || '')[name] || '');
const allowed = user => !user.suspended && (!production || user.role !== 'admin' ||
  (process.env.ADMIN_IDS || '').split(',').map(id => id.trim()).includes(String(user._id)));

async function startSession(req, res, user) {
  const token = randomBytes(32).toString('hex');
  const maxAge = 12 * 60 * 60 * 1000;
  await Session.deleteOne({ _id: sessionId(req) });
  await Session.create({
    _id: digest(token), userId: user._id, role: user.role,
    expiresAt: new Date(Date.now() + maxAge),
  });
  res.cookie(name, token, { ...options, maxAge });
}

async function logout(req, res, next) {
  try {
    await Session.deleteOne({ _id: sessionId(req) });
    res.clearCookie(name, options).sendStatus(204);
  } catch (error) { next(error); }
}

async function authenticate(req, res, next) {
  try {
    const session = await Session.findOne({ _id: sessionId(req), expiresAt: { $gt: new Date() } });
    const Model = session && getModelByRole(session.role);
    const user = Model && await Model.findOne({ _id: session.userId, role: session.role });
    if (!user || !allowed(user)) {
      return res.status(401).json({ success: false, message: 'Please sign in.' });
    }
    req.user = user;
    next();
  } catch (error) { next(error); }
}

function authorize(...roles) {
  if (roles.includes('buyer')) roles.push('consumer');
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    next();
  };
}

module.exports = { production, authenticate, authorize, startSession, logout, allowed, Session };
