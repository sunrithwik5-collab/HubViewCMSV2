// ─── State Utilities ────────────────────────────────────────────────────────
// NOTE: As of the MongoDB migration, this module NO LONGER reads or writes
// data/state.json. All application state (media, playlists, tv state,
// announcement, emergency, settings) now lives in MongoDB via the models in
// server/models/. This file only keeps the small, storage-agnostic helpers
// that routes still depend on: the uploads directory path and the
// human-readable file-size formatter used by routes/media.js.

const fs = require('fs');
const path = require('path');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

module.exports = { formatSize, UPLOADS_DIR };
