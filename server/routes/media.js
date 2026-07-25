const express = require('express');
const upload = require('../config/multer');
const cloudinary = require('../config/cloudinary');
const path = require('path');
const fs = require('fs');
const Media = require('../models/Media');
const { formatSize, UPLOADS_DIR } = require('../utils/state');

const router = express.Router();

/*const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/video\//i.test(file.mimetype)) return cb(null, true);
    cb(new Error('Only video files are allowed'));
  },
}); */

module.exports = (io) => {
  // GET /api/media — list all media, oldest first (matches original array
  // insertion order from state.json).
  router.get('/', async (req, res) => {
    try {
      const media = await Media.find().sort({ uploadedAt: 1 });
      res.json(media);
    } catch (e) {
      console.error('[Media] List error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  // POST /api/media/upload — save the file to disk (unchanged) and persist
  // its metadata to MongoDB instead of state.json.
 //old code for the multer while connecting to the cloudinary...
  /*  router.post('/upload', upload.single('video'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    try {
      const item = await Media.create({
        id: `video_${Date.now()}`,
        filename: req.file.filename,
        originalName: req.file.originalname,
        name: req.file.originalname.replace(/\.[^/.]+$/, ''),
        size: req.file.size,
        sizeFormatted: formatSize(req.file.size),
        uploadedAt: new Date(),
        url: `/uploads/${req.file.filename}`,
      });
      const allMedia = await Media.find().sort({ uploadedAt: 1 });
      io.emit('media:updated', allMedia);
      res.json(item);
    } catch (e) {
      console.error('[Media] Upload error:', e.message);
      res.status(500).json({ error: e.message });
    }
  }); */
  router.post('/upload', upload.single('video'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    console.log("Cloudinary Upload:", req.file);

    const item = await Media.create({
      id: `video_${Date.now()}`,

      // Cloudinary public ID
      filename: req.file.filename,

      // Original filename
      originalName: req.file.originalname,

      // Display name
      name: req.file.originalname.replace(/\.[^/.]+$/, ''),

      size: req.file.size,
      sizeFormatted: formatSize(req.file.size),

      uploadedAt: new Date(),

      // Cloudinary URL
      url: req.file.path,
    });

    const allMedia = await Media.find().sort({ uploadedAt: 1 });

    io.emit('media:updated', allMedia);

    res.json(item);

  } catch (e) {
    console.error('[Media] Upload error:', e);
    res.status(500).json({ error: e.message });
  }
});

  router.patch('/:id', async (req, res) => {
    try {
      const item = await Media.findOne({ id: req.params.id });
      if (!item) return res.status(404).json({ error: 'Not found' });
      const { name } = req.body;
      if (name && typeof name === 'string') item.name = name.trim();
      await item.save();
      const allMedia = await Media.find().sort({ uploadedAt: 1 });
      io.emit('media:updated', allMedia);
      res.json(item);
    } catch (e) {
      console.error('[Media] Update error:', e.message);
      res.status(500).json({ error: e.message });
    }
  });

  router.delete('/:id', async (req, res) => {
  try {
    const item = await Media.findOne({ id: req.params.id });

    if (!item) {
      return res.status(404).json({ error: 'Not found' });
    }

    // Delete from Cloudinary if it's a Cloudinary URL
    if (item.url.startsWith('https://res.cloudinary.com')) {
      try {
        const url = item.url;

        // Extract public_id from Cloudinary URL
        const publicId = url
          .split('/upload/')[1]
          .replace(/^v\d+\//, '')      // Remove version (v123456/)
          .replace(/\.[^/.]+$/, '');   // Remove file extension

        console.log('Deleting Cloudinary video:', publicId);

        await cloudinary.uploader.destroy(publicId, {
          resource_type: 'video',
        });

      } catch (err) {
        console.error('Cloudinary delete error:', err.message);
      }
    }

    // Delete MongoDB document
    await Media.deleteOne({ id: req.params.id });

    // Send updated media list to all clients
    const allMedia = await Media.find().sort({ uploadedAt: 1 });
    io.emit('media:updated', allMedia);

    res.json({ success: true });

  } catch (e) {
    console.error('[Media] Delete error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

  return router;
};
