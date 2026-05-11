# Login Page Backend — Private Authentication API

A secure, self-contained authentication API built from scratch for a Notion-like app login page. No external auth services — full control over the auth flow.

## Security Architecture

| Layer | Implementation |
|-------|---------------|
| **Password Hashing** | bcryptjs with 12 salt rounds |
| **Access Tokens** | JWT (15min expiry) |
| **Refresh Tokens** | Random 40-byte hex tokens (7-day expiry, rotation on use) |
| **CORS** | Locked to single frontend origin, credentials enabled |
| **CSRF** | Double-submit cookie pattern (cookie + header) |
| **Rate Limiting** | 100 req/15min global, 5 failed logins = 15min account lockout |
| **Security Headers** | Helmet.js (CSP, XSS, clickjacking protection) |
| **Input Validation** | Server-side email format, password length checks |
| **Token Rotation** | Refresh tokens are revoked and reissued on each refresh |
| **Password Reset** | Expiring tokens (1hr), single-use, revokes all sessions |

## Endpoints

### `GET /health`
Health check. No auth required.

**Response:**
```json
{ "status": "ok", "timestamp": "2026-05-11T08:00:00.000Z" }
```

---

### `GET /auth/csrf-token`
Get a CSRF token. Sets `csrf-token` cookie. Frontend must read this cookie and send it as `X-CSRF-Token` header on all state-changing requests.

**Response:**
```json
{ "csrfToken": "abc123..." }
```

---

### `POST /auth/register`
Create a new account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "User Name (optional)"
}
```

**Success (201):**
```json
{
  "message": "Registration successful",
  "user": { "id": "uuid", "email": "user@example.com", "name": "User Name" },
  "accessToken": "eyJhbG...",
  "refreshToken": "hex-token...",
  "expiresAt": "2026-05-18T08:00:00.000Z"
}
```

**Errors:** `MISSING_FIELDS` (400), `WEAK_PASSWORD` (400), `INVALID_EMAIL` (400), `EMAIL_EXISTS` (409)

---

### `POST /auth/login`
Authenticate with email and password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Success (200):**
```json
{
  "message": "Login successful",
  "user": { "id": "uuid", "email": "user@example.com", "name": "User Name" },
  "accessToken": "eyJhbG...",
  "refreshToken": "hex-token...",
  "expiresAt": "2026-05-18T08:00:00.000Z"
}
```

**Errors:** `MISSING_FIELDS` (400), `INVALID_CREDENTIALS` (401), `ACCOUNT_LOCKED` (429)

**Rate Limiting:** After 5 failed attempts, account locks for 15 minutes. Response includes `remainingAttempts` or `remainingMinutes`.

---

### `POST /auth/refresh`
Exchange a refresh token for new access + refresh tokens (rotation).

**Request:**
```json
{ "refreshToken": "hex-token..." }
```

**Success (200):**
```json
{
  "accessToken": "eyJhbG...",
  "refreshToken": "new-hex-token...",
  "expiresAt": "2026-05-18T08:00:00.000Z"
}
```

**Errors:** `MISSING_TOKEN` (400), `INVALID_TOKEN` (401), `TOKEN_REVOKED` (401), `TOKEN_EXPIRED` (401)

---

### `POST /auth/logout`
Revoke refresh token(s). Optionally pass a specific refresh token, or use JWT auth header to revoke all.

**Request (optional):**
```json
{ "refreshToken": "hex-token..." }
```

**Headers (optional):** `Authorization: Bearer <jwt>`

**Success (200):**
```json
{ "message": "Logged out successfully" }
```

---

### `POST /auth/forgot-password`
Request a password reset link. Always returns success to prevent email enumeration.

**Request:**
```json
{ "email": "user@example.com" }
```

**Success (200):**
```json
{ "message": "If the email exists, a reset link has been sent." }
```

**Dev mode only:** Also returns `resetToken` and `resetLink` for testing.

---

### `POST /auth/reset-password`
Reset password using a reset token.

**Request:**
```json
{
  "token": "reset-token-from-email",
  "newPassword": "NewSecurePass456!"
}
```

**Success (200):**
```json
{ "message": "Password reset successful. Please log in with your new password." }
```

**Errors:** `MISSING_FIELDS` (400), `WEAK_PASSWORD` (400), `INVALID_TOKEN` (400), `TOKEN_USED` (400), `TOKEN_EXPIRED` (400)

---

### `GET /auth/me`
Get current user info. Requires valid JWT in Authorization header.

**Headers:** `Authorization: Bearer <jwt>`

**Success (200):**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "User Name",
    "createdAt": "2026-05-11T08:00:00.000Z",
    "emailVerified": false
  }
}
```

**Errors:** `MISSING_TOKEN` (401), `TOKEN_EXPIRED` (401), `INVALID_TOKEN` (401)

## Error Codes

| Code | Meaning |
|------|---------|
| `MISSING_FIELDS` | Required fields not provided |
| `WEAK_PASSWORD` | Password too short (< 8 chars) |
| `INVALID_EMAIL` | Email format invalid |
| `EMAIL_EXISTS` | Email already registered |
| `INVALID_CREDENTIALS` | Wrong email or password |
| `ACCOUNT_LOCKED` | Too many failed attempts |
| `MISSING_TOKEN` | No auth/refresh token provided |
| `INVALID_TOKEN` | Token is invalid |
| `TOKEN_EXPIRED` | Token has expired |
| `TOKEN_REVOKED` | Token has been revoked |
| `TOKEN_USED` | Reset token already used |
| `USER_NOT_FOUND` | User doesn't exist |
| `CSRF_MISSING` | CSRF token not provided |
| `CSRF_INVALID` | CSRF token mismatch |
| `RATE_LIMITED` | Global rate limit exceeded |
| `SERVER_ERROR` | Internal server error |

## Security Headers (Helmet.js)

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=15552000; includeSubDomains`
- `Content-Security-Policy` (configured per environment)

## Running

```bash
# Development
npm run dev

# Production
NODE_ENV=production npm start
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3001 | Server port |
| `NODE_ENV` | development | Environment mode |
| `JWT_SECRET` | (dev only) | JWT signing secret |
| `JWT_REFRESH_SECRET` | (dev only) | Refresh token signing secret |
| `JWT_EXPIRY` | 15m | Access token lifetime |
| `JWT_REFRESH_EXPIRY` | 7d | Refresh token lifetime |
| `FRONTEND_URL` | http://localhost:3000 | CORS allowed origin |
| `LOGIN_RATE_LIMIT_MAX` | 5 | Failed attempts before lockout |
| `ACCOUNT_LOCKOUT_DURATION_MS` | 900000 | Lockout duration (15min) |

## Frontend Integration

1. Call `GET /auth/csrf-token` on page load to get the CSRF cookie
2. Read the `csrf-token` cookie value
3. Include it as `X-CSRF-Token` header on all POST/PUT/DELETE requests
4. Store `accessToken` in memory (not localStorage)
5. Store `refreshToken` in httpOnly cookie or secure storage
6. Use `POST /auth/refresh` when access token expires (check 401 response)
7. Include `Authorization: Bearer <accessToken>` on authenticated requests
