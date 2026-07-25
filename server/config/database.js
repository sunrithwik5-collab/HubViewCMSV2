// ─── MongoDB Connection (Mongoose) ─────────────────────────────────────────
// This module is responsible ONLY for establishing a connection to
// MongoDB Atlas. It does not define any schemas/models and does not
// touch the existing JSON-based state (utils/state.js). It is a
// standalone, additive piece of infrastructure.

require('dotenv').config();
const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the MONGO_URI defined in server/.env
 *
 * - Resolves once the connection is successfully established.
 * - Rejects (throws) if MONGO_URI is missing or the connection fails,
 *   so the caller (server.js) can decide how to handle a fatal
 *   startup error (e.g. process.exit(1)).
 */
async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in server/.env');
  }

  // Recommended Mongoose behavior: fail fast on bad queries instead of
  // silently buffering them while disconnected.
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(mongoUri);

    console.log(`✅ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);

    // ─── Connection event listeners (post-initial-connect) ────────────────
    // These help surface issues that occur AFTER the initial successful
    // connection (e.g. network blips), without crashing the process.
    mongoose.connection.on('error', (err) => {
      console.error('[MongoDB] Connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('[MongoDB] Reconnected.');
    });

    return mongoose.connection;
  } catch (err) {
    // Let the caller decide what to do (e.g. exit the process on startup).
    console.error('❌ MongoDB initial connection failed:', err.message);
    throw err;
  }
}

module.exports = connectDB;
