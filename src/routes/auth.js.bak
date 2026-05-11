const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const config = require('../config');
const store = require('../db/store');
const { authenticateJWT, generateCsrfToken } = require('../middleware/auth');

const router = express.Router();

// ─── Helper: Generate Tokens ──────────────────────────────

function generateAccessToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, name: user.name },
    config.jwt.secret,
    { expiresIn: config.jwt.expiry }
  );
}

function generateRefreshToken(user) {
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  store.storeRefreshToken(token, user.id, expiresAt.toISOString());
  return { token, expiresAt };
}

// ─── POST /auth/csrf-token ─────────────────────────────────

router.get('/csrf-token', (req, res) => {
  const token = generateCsrfToken(req, res);
  res.json({ csrfToken: token });
});

// ─── POST /auth/register ───────────────────────────────────

router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required', code: 'MISSING_FIELDS' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters', code: 'WEAK_PASSWORD' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format', code: 'INVALID_EMAIL' });
    }

    // Check if user exists
    const existing = store.getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered', code: 'EMAIL_EXISTS' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = await store.createUser({ email, passwordHash, name });

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refresh = generateRefreshToken(user);

    res.status(201).json({
      message: 'Registration successful',
      user: { id: user.id, email: user.email, name: user.name },
      accessToken,
      refreshToken: refresh.token,
      expiresAt: refresh.expiresAt,
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Internal server error', code: 'SERVER_ERROR' });
  }
});

// ─── POST /auth/login ──────────────────────────────────────

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required', code: 'MISSING_FIELDS' });
    }

    // Check rate limit / account lockout
    const attempt = store.recordLoginAttempt(email);
    if (attempt.locked) {
      const remainingMs = attempt.lockedUntil - Date.now();
      const remainingMin = Math.ceil(remainingMs / 60000);
      return res.status(429).json({
        error: `Account locked. Try again in ${remainingMin} minute(s).`,
        code: 'ACCOUNT_LOCKED',
        lockedUntil: attempt.lockedUntil,
        remainingMinutes: remainingMin,
      });
    }

    // Find user
    const user = store.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      const remaining = config.rateLimit.loginMaxAttempts - attempt.count;
      return res.status(401).json({
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
        remainingAttempts: Math.max(0, remaining),
      });
    }

    // Success — reset login attempts
    await store.resetLoginAttempts(email);

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refresh = generateRefreshToken(user);

    res.json({
      message: 'Login successful',
      user: { id: user.id, email: user.email, name: user.name },
      accessToken,
      refreshToken: refresh.token,
      expiresAt: refresh.expiresAt,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error', code: 'SERVER_ERROR' });
  }
});

// ─── POST /auth/refresh ────────────────────────────────────

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required', code: 'MISSING_TOKEN' });
    }

    const stored = store.getRefreshToken(refreshToken);
    if (!stored) {
      return res.status(401).json({ error: 'Invalid refresh token', code: 'INVALID_TOKEN' });
    }

    if (stored.revoked) {
      return res.status(401).json({ error: 'Refresh token revoked', code: 'TOKEN_REVOKED' });
    }

    if (new Date(stored.expiresAt) < new Date()) {
      return res.status(401).json({ error: 'Refresh token expired', code: 'TOKEN_EXPIRED' });
    }

    // Revoke old token (rotation)
    await store.revokeRefreshToken(refreshToken);

    // Get user
    const user = store.getUserById(stored.userId);
    if (!user) {
      return res.status(401).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    // Issue new tokens
    const accessToken = generateAccessToken(user);
    const newRefresh = generateRefreshToken(user);

    res.json({
      accessToken,
      refreshToken: newRefresh.token,
      expiresAt: newRefresh.expiresAt,
    });
  } catch (err) {
    console.error('Refresh error:', err);
    res.status(500).json({ error: 'Internal server error', code: 'SERVER_ERROR' });
  }
});

// ─── POST /auth/logout ─────────────────────────────────────

router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await store.revokeRefreshToken(refreshToken);
    }

    // Also revoke all tokens for this user if authenticated
    if (req.user && req.user.userId) {
      await store.revokeAllUserRefreshTokens(req.user.userId);
    }

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Internal server error', code: 'SERVER_ERROR' });
  }
});

// ─── POST /auth/forgot-password ────────────────────────────

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required', code: 'MISSING_FIELDS' });
    }

    // Always return success to prevent email enumeration
    const user = store.getUserByEmail(email);
    if (!user) {
      return res.json({ message: 'If the email exists, a reset link has been sent.' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + config.passwordReset.tokenExpiryMs);

    await store.storePasswordResetToken(resetToken, email, expiresAt.toISOString());

    // In production, send email here. For now, return token for testing.
    const resetLink = `${config.cors.frontendUrl}/reset-password?token=${resetToken}`;

    console.log(`[DEV] Password reset link for ${email}: ${resetLink}`);

    res.json({
      message: 'If the email exists, a reset link has been sent.',
      // In production, NEVER return the token in the response
      ...(config.isProduction ? {} : { resetToken, resetLink }),
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Internal server error', code: 'SERVER_ERROR' });
  }
});

// ─── POST /auth/reset-password ─────────────────────────────

router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required', code: 'MISSING_FIELDS' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters', code: 'WEAK_PASSWORD' });
    }

    const stored = store.getPasswordResetToken(token);
    if (!stored) {
      return res.status(400).json({ error: 'Invalid or expired reset token', code: 'INVALID_TOKEN' });
    }

    if (stored.used) {
      return res.status(400).json({ error: 'Reset token already used', code: 'TOKEN_USED' });
    }

    if (new Date(stored.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'Reset token expired', code: 'TOKEN_EXPIRED' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // Update user password
    const user = store.getUserByEmail(stored.email);
    if (!user) {
      return res.status(400).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    await store.updateUser(stored.email, { passwordHash });

    // Mark token as used
    await store.usePasswordResetToken(token);

    // Revoke all refresh tokens for security
    await store.revokeAllUserRefreshTokens(user.id);

    res.json({ message: 'Password reset successful. Please log in with your new password.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Internal server error', code: 'SERVER_ERROR' });
  }
});

// ─── GET /auth/me ──────────────────────────────────────────

router.get('/me', authenticateJWT, (req, res) => {
  const user = store.getUserById(req.user.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
  }

  res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      emailVerified: user.emailVerified,
    },
  });
});

module.exports = router;
