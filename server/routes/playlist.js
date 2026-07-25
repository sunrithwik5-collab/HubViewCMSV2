const express = require('express');
const Playlist = require('../models/Playlist');

const router = express.Router();

module.exports = (io) => {
  router.get('/', async (req, res) => {
    try {
      const playlists = await Playlist.find().sort({ createdAt: 1 });
      res.json(playlists);
    } catch (e) {
      console.error('[Playlist] List error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.post('/', async (req, res) => {
    const { name, desc } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    try {
      const playlist = await Playlist.create({
        id: `pl_${Date.now()}`,
        name: name.trim(),
        desc: (desc || '').trim(),
        tracks: [],
        createdAt: new Date(),
        active: false,
      });
      const allPlaylists = await Playlist.find().sort({ createdAt: 1 });
      io.emit('playlist:updated', allPlaylists);
      res.json(playlist);
    } catch (e) {
      console.error('[Playlist] Create error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.patch('/:id', async (req, res) => {
    try {
      const pl = await Playlist.findOne({ id: req.params.id });
      if (!pl) return res.status(404).json({ error: 'Not found' });
      const { name, desc, tracks, active } = req.body;
      if (name !== undefined) pl.name = name;
      if (desc !== undefined) pl.desc = desc;
      if (tracks !== undefined) pl.tracks = tracks;
      if (active) {
        // Mirror original behavior: deactivate every other playlist, then
        // activate this one.
        await Playlist.updateMany({ id: { $ne: pl.id } }, { active: false });
        pl.active = true;
      }
      await pl.save();
      const allPlaylists = await Playlist.find().sort({ createdAt: 1 });
      io.emit('playlist:updated', allPlaylists);
      res.json(pl);
    } catch (e) {
      console.error('[Playlist] Update error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      const pl = await Playlist.findOneAndDelete({ id: req.params.id });
      if (!pl) return res.status(404).json({ error: 'Not found' });
      const allPlaylists = await Playlist.find().sort({ createdAt: 1 });
      io.emit('playlist:updated', allPlaylists);
      res.json({ success: true });
    } catch (e) {
      console.error('[Playlist] Delete error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
