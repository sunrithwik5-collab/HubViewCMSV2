// ─── One-Time JSON → MongoDB Migration ─────────────────────────────────────
// This is NOT part of the running app. It's a standalone script you run
// ONCE, by hand, to copy whatever is currently sitting in
// server/data/state.json (your real media metadata, playlists, settings,
// etc.) into MongoDB Atlas before you start relying on the app in its new,
// MongoDB-backed form.
//
// Usage:
//   cd server
//   node scripts/migrateJsonToMongo.js
//
// It is safe to run more than once — every write is an upsert keyed on the
// same `id` (or the fixed singleton key) used by the app itself, so re-running
// just overwrites with the same JSON values instead of creating duplicates.

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const connectDB = require('../config/database');
const Media = require('../models/Media');
const Playlist = require('../models/Playlist');
const TVState = require('../models/TVState');
const Announcement = require('../models/Announcement');
const Emergency = require('../models/Emergency');
const Settings = require('../models/Settings');

const STATE_FILE = path.join(__dirname, '..', 'data', 'state.json');

async function migrate() {
  if (!fs.existsSync(STATE_FILE)) {
    console.log(`No file found at ${STATE_FILE} — nothing to migrate.`);
    return;
  }

  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));

  await connectDB();

  console.log(`Migrating ${state.media?.length || 0} media item(s)...`);
  for (const item of state.media || []) {
    await Media.findOneAndUpdate({ id: item.id }, item, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  }

  console.log(`Migrating ${state.playlists?.length || 0} playlist(s)...`);
  for (const pl of state.playlists || []) {
    await Playlist.findOneAndUpdate({ id: pl.id }, pl, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  }

  console.log('Migrating TV state...');
  await TVState.findOneAndUpdate(
    { singleton: 'main' },
    { ...(state.tvState || {}), singleton: 'main' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log('Migrating announcement...');
  await Announcement.findOneAndUpdate(
    { singleton: 'main' },
    { ...(state.announcement || {}), singleton: 'main' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log('Migrating emergency...');
  await Emergency.findOneAndUpdate(
    { singleton: 'main' },
    { ...(state.emergency || {}), singleton: 'main' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log('Migrating settings...');
  await Settings.findOneAndUpdate(
    { singleton: 'main' },
    { ...(state.settings || {}), singleton: 'main' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log('✅ Migration complete. Your existing media, playlists, TV state,');
  console.log('   announcement, emergency, and settings are now in MongoDB Atlas.');

  await mongoose.connection.close();
  process.exit(0);
}

migrate().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
