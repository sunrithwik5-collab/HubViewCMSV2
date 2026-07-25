const express = require('express');
const Settings = require('../models/Settings');

const router = express.Router();

module.exports = (io) => {
  router.get('/', async (req, res) => {
    try {
      const settings = await Settings.getSingleton();
      res.json(settings);
    } catch (e) {
      console.error('[Settings] Fetch error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.patch('/', async (req, res) => {
    try {
      // Shallow-merge behavior preserved: only fields present in req.body
      // are updated, everything else stays as-is.
      const settings = await Settings.findOneAndUpdate(
        { singleton: 'main' },
        { $set: req.body },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      io.emit('settings:updated', settings);
      res.json(settings);
    } catch (e) {
      console.error('[Settings] Update error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
