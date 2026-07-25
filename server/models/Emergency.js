// ─── Emergency Model (Singleton) ────────────────────────────────────────────
// Mirrors the old `state.emergency` object — a single "current emergency"
// record, not a collection of many.

const mongoose = require('mongoose');

const emergencySchema = new mongoose.Schema(
  {
    singleton: { type: String, required: true, unique: true, default: 'main' },
    active: { type: Boolean, default: false },
    code: { type: String, default: null },
    startTime: { type: Date, default: null },
    triggeredBy: { type: String, default: null },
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

emergencySchema.statics.getSingleton = async function () {
  return this.findOneAndUpdate(
    { singleton: 'main' },
    { $setOnInsert: { singleton: 'main' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('Emergency', emergencySchema);
