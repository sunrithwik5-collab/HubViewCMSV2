// ─── Auth Routes ────────────────────────────────────────────────────────────
// Mounted at /api/auth in server.js. Only login (+ "who am I") live here —
// there is intentionally no public registration endpoint; the first admin
// account is created via scripts/createAdmin.js (see README).

const express = require('express');
const authController = require('./auth.controller');
const authenticate = require('./auth.middleware');

const router = express.Router();

router.post('/login', authController.login);
router.get('/me', authenticate, authController.me);

module.exports = router;
