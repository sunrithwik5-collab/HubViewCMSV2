// ─── Media Model ────────────────────────────────────────────────────────────
// Mirrors the exact shape of a media item that used to live inside
// data/state.json's `media` array. `id` (NOT Mongo's `_id`) remains the
// public identifier used by the frontend and in route params (/api/media/:id),
// so existing request/response contracts don't change.

const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    name: { type: String, required: true },
    size: { type: Number, required: true },
    sizeFormatted: { type: String, required: true },
    uploadedAt: { type: Date, required: true, default: Date.now },
    url: { type: String, required: true },
  },
  {
    versionKey: false, // no __v in API responses (matches old JSON shape)
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id; // frontend only ever knew about the custom `id` field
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

module.exports = mongoose.model('Media', mediaSchema);
