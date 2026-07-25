const express = require('express');
const Announcement = require('../models/Announcement');

const router = express.Router();

module.exports = (io) => {
  router.get('/', async (req, res) => {
    try {
      const announcement = await Announcement.getSingleton();
      res.json(announcement);
    } catch (e) {
      console.error('[Announcement] Fetch error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.post('/publish', async (req, res) => {
    const { title, content, type } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'title and content required' });
    try {
      const announcement = await Announcement.findOneAndUpdate(
        { singleton: 'main' },
        {
          active: true,
          title: title.trim(),
          content: content.trim(),
          type: (type || 'General').trim(),
        },
        { upsert: true, new: true }
      );
      io.emit('announcement:publish', announcement);
      res.json(announcement);
    } catch (e) {
      console.error('[Announcement] Publish error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.post('/clear', async (req, res) => {
    try {
      await Announcement.findOneAndUpdate(
        { singleton: 'main' },
        { active: false, title: '', content: '', type: '' },
        { upsert: true, new: true }
      );
      io.emit('announcement:clear');
      res.json({ success: true });
    } catch (e) {
      console.error('[Announcement] Clear error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
