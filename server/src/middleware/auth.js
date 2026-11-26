const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { findUserById } = require('../utils/userHelper');

const authenticate = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await findUserById(decoded.id, decoded.role);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account not found or session has expired.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token. Please log in again.',
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    // Treat 'consumer' and 'buyer' as interchangeable
    const normalizedAllowedRoles = roles.map((r) => r.toLowerCase());
    if (normalizedAllowedRoles.includes('buyer') && !normalizedAllowedRoles.includes('consumer')) {
      normalizedAllowedRoles.push('consumer');
    }
    if (normalizedAllowedRoles.includes('consumer') && !normalizedAllowedRoles.includes('buyer')) {
      normalizedAllowedRoles.push('buyer');
    }

    const userRole = (req.user.role || '').toLowerCase();

    if (!normalizedAllowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to ${roles.join(' / ')} role(s). Your current role is '${req.user.role}'.`,
      });
    }

    next();
  };
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, env.JWT_SECRET);
      const user = await findUserById(decoded.id, decoded.role);
      if (user) req.user = user;
    }
  } catch (err) {
    // Ignore error in optionalAuth
  }
  next();
};

module.exports = {
  authenticate,
  authorize,
  optionalAuth,
};
