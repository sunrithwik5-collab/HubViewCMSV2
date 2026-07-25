// ─── Settings Model (Singleton) ─────────────────────────────────────────────
// Mirrors the old `state.settings` object. Fields match the known keys
// used throughout the app today (hospitalName, address, phone, emergency,
// language, timezone) — the same set that ever appeared in state.json.

const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    singleton: { type: String, required: true, unique: true, default: 'main' },
    hospitalName: { type: String, default: '' },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
    emergency: { type: String, default: '' },
    language: { type: String, default: 'en' },
    timezone: { type: String, default: 'ist' },
  },
  {
    versionKey: false,
    // The original code merged `req.body` into settings with a plain object
    // spread, with no key validation. `strict: false` preserves that: any
    // extra keys sent by the frontend still get saved instead of being
    // silently dropped by schema enforcement.
    strict: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.singleton;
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

settingsSchema.statics.getSingleton = async function () {
  return this.findOneAndUpdate(
    { singleton: 'main' },
    { $setOnInsert: { singleton: 'main' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('Settings', settingsSchema);
