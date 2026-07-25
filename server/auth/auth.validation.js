// ─── Auth Validation ────────────────────────────────────────────────────────
// Small, dependency-free request validators for the auth module. The rest
// of the project doesn't use a validation library (Joi/Zod/etc.), so this
// follows the existing style of plain hand-written checks (see the
// `if (!name) return res.status(400)...` pattern in routes/playlist.js).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates a POST /auth/login body.
 * Returns { valid: true } or { valid: false, error: string }.
 */
function validateLogin(body) {
  const { email, password } = body || {};

  if (!email || typeof email !== 'string' || !email.trim()) {
    return { valid: false, error: 'Email is required' };
  }
  if (!EMAIL_RE.test(email.trim())) {
    return { valid: false, error: 'Enter a valid email address' };
  }
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password is required' };
  }

  return { valid: true };
}

module.exports = { validateLogin };
