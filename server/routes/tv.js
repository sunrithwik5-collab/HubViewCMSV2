const express = require('express');
const TVState = require('../models/TVState');
const Emergency = require('../models/Emergency');
const Announcement = require('../models/Announcement');

const router = express.Router();

module.exports = (io) => {
  router.get('/state', async (req, res) => {
    try {
      const [tvState, emergency, announcement] = await Promise.all([
        TVState.getSingleton(),
        Emergency.getSingleton(),
        Announcement.getSingleton(),
      ]);
      res.json({
        ...tvState.toObject(),
        emergency: emergency.toObject(),
        announcement: announcement.toObject(),
      });
    } catch (e) {
      console.error('[TV] State fetch error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
