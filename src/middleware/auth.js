const jwt = require('jsonwebtoken');
const config = require('../config');
const store = require('../db/store');

/**
 * Verify JWT access token from Authorization header.
 * Attaches decoded payload to req.user.
 */
function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required', code: 'MISSING_TOKEN' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token', code: 'INVALID_TOKEN' });
  }
}

/**
 * Optional auth - attaches user if token present, but doesn't fail if missing.
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      req.user = decoded;
    } catch (err) {
      // Token invalid, continue without user
    }
  }
  next();
}

/**
 * CSRF token validation.
 * Expects x-csrf-token header matching the csrf cookie.
 */
function validateCsrf(req, res, next) {
  // Skip for GET/HEAD/OPTIONS
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const headerToken = req.headers['x-csrf-token'];
  const cookieToken = req.cookies && req.cookies['csrf-token'];

  if (!headerToken || !cookieToken) {
    return res.status(403).json({ error: 'CSRF token missing', code: 'CSRF_MISSING' });
  }

  if (headerToken !== cookieToken) {
    return res.status(403).json({ error: 'CSRF token mismatch', code: 'CSRF_INVALID' });
  }

  next();
}

/**
 * Generate a CSRF token and set it as a cookie.
 * Note: secure=false because we're on HTTP. Set to true when HTTPS is enabled.
 */
function generateCsrfToken(req, res) {
  const crypto = require('crypto');
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie('csrf-token', token, {
    httpOnly: false,
    // secure: false,
    sameSite: 'strict',
    maxAge: 24 * 60 * 60 * 1000,
  });
  return token;
}

module.exports = { authenticateJWT, optionalAuth, validateCsrf, generateCsrfToken };
