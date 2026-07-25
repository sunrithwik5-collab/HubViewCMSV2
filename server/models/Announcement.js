// ─── Announcement Model (Singleton) ─────────────────────────────────────────
// Mirrors the old `state.announcement` object — a single "current
// announcement" record, not a collection of many.

const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    singleton: { type: String, required: true, unique: true, default: 'main' },
    active: { type: Boolean, default: false },
    title: { type: String, default: '' },
    content: { type: String, default: '' },
    type: { type: String, default: '' },
  },
  {
    versionKey: false,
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

announcementSchema.statics.getSingleton = async function () {
  return this.findOneAndUpdate(
    { singleton: 'main' },
    { $setOnInsert: { singleton: 'main' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('Announcement', announcementSchema);
