// ─── Auth Service ───────────────────────────────────────────────────────────
// All password-hashing / JWT / user-lookup logic lives here, kept separate
// from the controller (HTTP layer) and middleware (request-guarding layer)
// so each piece has a single responsibility.

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const SALT_ROUNDS = 10;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    // Fail loudly rather than silently signing tokens with `undefined`.
    throw new Error('JWT_SECRET is not defined in server/.env');
  }
  return secret;
}

/** Hashes a plain-text password for storage. Never store passwords raw. */
async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

/** Compares a plain-text password against the stored bcrypt hash. */
async function comparePassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

/** Looks up a user by email, including the (normally hidden) password hash. */
async function findUserByEmail(email) {
  return User.findOne({ email: email.trim().toLowerCase() }).select('+password');
}

/** Signs a JWT carrying the user's id, email, and role. */
function generateToken(user) {
  return jwt.sign(
    { id: String(user._id), email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/** Verifies a JWT and returns its decoded payload, or throws if invalid/expired. */
function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/**
 * Authenticates an email/password pair.
 * Returns the user (safe, no password) + a signed token, or throws an
 * Error with a `.status` the controller can use for the HTTP response.
 */
async function login(email, password) {
  const user = await findUserByEmail(email);
  if (!user) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const passwordMatches = await comparePassword(password, user.password);
  if (!passwordMatches) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const token = generateToken(user);
  return { token, user: user.toJSON() };
}

/** Creates a new user with a hashed password. Used by the admin seed script. */
async function createUser({ name, email, password, role }) {
  const passwordHash = await hashPassword(password);
  return User.create({
    name,
    email: email.trim().toLowerCase(),
    password: passwordHash,
    role: role || 'admin',
  });
}

module.exports = {
  hashPassword,
  comparePassword,
  findUserByEmail,
  generateToken,
  verifyToken,
  login,
  createUser,
};
