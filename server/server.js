// ─── ENV ─────────────────────────────────────────────────────────────────────
// Load environment variables (PORT, MONGO_URI) before anything else runs.
require('dotenv').config();


const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');

const connectDB = require('./config/database');
const { UPLOADS_DIR } = require('./utils/state');
const authenticate = require('./auth/auth.middleware');


const cloudinary = require("./config/cloudinary");

const app = express();
const httpServer = http.createServer(app);

// ─── CORS ────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:4173',
  'http://localhost:4174',
  'http://localhost:8080',
  'http://localhost:8081',
  'http://192.168.56.1:8080',
  'http://192.168.56.1:8081',
];

const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST', 'PATCH', 'DELETE'], credentials: true },
});

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

// ─── ROUTES ──────────────────────────────────────────────────────────────────
// /api/auth is public (login itself can't require a token). /api/tv is the
// public TV-display feed and stays unauthenticated on purpose — the display
// units never log in. Every other /api/* module is an admin-facing route
// and is protected by the `authenticate` middleware.
app.use('/api/auth', require('./auth/auth.routes'));
app.use('/api/media', authenticate, require('./routes/media')(io));
app.use('/api/playlists', authenticate, require('./routes/playlist')(io));
app.use('/api/tv', require('./routes/tv')(io));
app.use('/api/announcement', authenticate, require('./routes/announcement')(io));
app.use('/api/emergency', authenticate, require('./routes/emergency')(io));
app.use('/api/settings', authenticate, require('./routes/settings')(io));

// ─── SOCKET.IO ───────────────────────────────────────────────────────────────
require('./routes/socket')(io);

// ─── ERROR HANDLER ───────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.message);
  res.status(500).json({ error: err.message });
});

// ─── START ───────────────────────────────────────────────────────────────────
// MongoDB must connect successfully BEFORE the HTTP/Socket.IO server starts
// accepting traffic. If the connection fails, log the error and exit so the
// process manager (nodemon/pm2/etc.) can surface the failure immediately
// instead of the app running in a half-working state.
const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await connectDB();

    console.log("✅ Cloudinary configured:", cloudinary.config().cloud_name);

  } catch (err) {
    console.error('❌ Failed to connect to MongoDB. Server will not start.');
    console.error(err);
    process.exit(1);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 HubView Server running on http://localhost:${PORT}`);
    console.log(`   Uploads: ${UPLOADS_DIR}`);
    console.log(`   Modules: media | playlists | tv | announcement | emergency | settings\n`);
  });
}

startServer();
