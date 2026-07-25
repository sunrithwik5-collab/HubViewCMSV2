// ─── Auth Middleware ────────────────────────────────────────────────────────
// Guards routes behind a valid JWT. Reads `Authorization: Bearer <token>`,
// verifies it, and attaches the decoded payload (id/email/role) to
// req.user. Mount this in front of any router that should require login
// (see server.js) — it does not touch the routers themselves.

const authService = require('./auth.service');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  try {
    const decoded = authService.verifyToken(token);
    req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
    next();
  } catch (e) {
    const message = e.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Invalid or expired token';
    return res.status(401).json({ success: false, error: message });
  }
}

module.exports = authenticate;
