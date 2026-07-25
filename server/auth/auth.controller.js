// ─── Auth Controller ────────────────────────────────────────────────────────
// Thin HTTP layer: validate the request, delegate to auth.service, shape
// the response. Mirrors the try/catch + `console.error('[X] ... error:')`
// style used throughout server/routes/*.js.

const { validateLogin } = require('./auth.validation');
const authService = require('./auth.service');

async function login(req, res) {
  const { valid, error } = validateLogin(req.body);
  if (!valid) {
    return res.status(400).json({ success: false, error });
  }

  const { email, password } = req.body;

  try {
    const { token, user } = await authService.login(email, password);
    res.json({ success: true, token, user });
  } catch (e) {
    console.error('[Auth] Login error:', e.message);
    res.status(e.status || 500).json({ success: false, error: e.message });
  }
}

/** GET /api/auth/me — returns the currently authenticated user. */
async function me(req, res) {
  res.json({ success: true, user: req.user });
}

module.exports = { login, me };
