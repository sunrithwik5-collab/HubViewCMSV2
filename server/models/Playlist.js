// ─── Playlist Model ─────────────────────────────────────────────────────────
// Mirrors the exact shape of a playlist that used to live inside
// data/state.json's `playlists` array, including embedded `tracks`.

const mongoose = require('mongoose');

// Tracks are embedded sub-documents (no independent collection) — same as
// before, where `tracks` was just a plain array nested inside a playlist.
// Fields are typed but intentionally NOT required — the original code never
// validated track shape on PATCH (`pl.tracks = tracks` accepted whatever the
// client sent), so we don't want new validation errors to appear where none
// existed before.
const trackSchema = new mongoose.Schema(
  {
    id: String,
    mediaId: String,
    name: String,
    url: String,
    filename: String,
  },
  { _id: false, strict: false } // no separate Mongo _id per track; allow unknown fields through unchanged
);

const playlistSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    desc: { type: String, default: '' },
    tracks: { type: [trackSchema], default: [] },
    createdAt: { type: Date, required: true, default: Date.now },
    active: { type: Boolean, default: false },
  },
  {
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id;
        return ret;
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        delete ret._id;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('Playlist', playlistSchema);
