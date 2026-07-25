const express = require('express');
const Emergency = require('../models/Emergency');

const router = express.Router();

module.exports = (io) => {
  router.get('/', async (req, res) => {
    try {
      const emergency = await Emergency.getSingleton();
      res.json(emergency);
    } catch (e) {
      console.error('[Emergency] Fetch error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.post('/start', async (req, res) => {
    const { code, triggeredBy } = req.body;
    if (!code) return res.status(400).json({ error: 'code required' });
    try {
      const emergency = await Emergency.findOneAndUpdate(
        { singleton: 'main' },
        {
          active: true,
          code: code.trim(),
          startTime: new Date(),
          triggeredBy: (triggeredBy || 'Admin').trim(),
        },
        { upsert: true, new: true }
      );
      io.emit('emergency:start', emergency);
      res.json(emergency);
    } catch (e) {
      console.error('[Emergency] Start error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.post('/cancel', async (req, res) => {
    try {
      await Emergency.findOneAndUpdate(
        { singleton: 'main' },
        { active: false, code: null, startTime: null, triggeredBy: null },
        { upsert: true, new: true }
      );
      io.emit('emergency:cancel');
      res.json({ success: true });
    } catch (e) {
      console.error('[Emergency] Cancel error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
