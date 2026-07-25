// ─── User Model ─────────────────────────────────────────────────────────────
// Backs the authentication system. Passwords are always stored hashed
// (bcrypt) — the schema never accepts or exposes a plain-text password.
// `id` is intentionally NOT added here (unlike Media/Playlist/etc.) since
// nothing outside the auth module ever needs to reference a user by a
// custom public id; Mongo's own `_id` is fine for that.

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    password: { type: String, required: true, select: false },
    role: { type: String, default: 'admin' },
  },
  {
    timestamps: true, // createdAt / updatedAt
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.password; // never leak the hash, even if re-selected
        return ret;
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.password;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('User', userSchema);
