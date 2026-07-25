// ─── TV State Model (Singleton) ─────────────────────────────────────────────
// The app only ever has ONE tv state document, exactly like the old
// `state.tvState` object in state.json. We enforce that with a fixed
// `singleton: 'main'` key and a helper that gets-or-creates it.

const mongoose = require('mongoose');

const tvStateSchema = new mongoose.Schema(
  {
    singleton: { type: String, required: true, unique: true, default: 'main' },
    playing: { type: Boolean, default: false },
    muted: { type: Boolean, default: false },
    currentVideo: { type: String, default: null },
    currentPlaylistId: { type: String, default: null },
  },
  {
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.singleton; // internal-only, never part of the API shape
        return ret;
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.singleton;
        return ret;
      },
    },
  }
);

// Fetch the single TV state document, creating it with defaults if it
// doesn't exist yet (first run after migration).
tvStateSchema.statics.getSingleton = async function () {
  return this.findOneAndUpdate(
    { singleton: 'main' },
    { $setOnInsert: { singleton: 'main' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('TVState', tvStateSchema);
