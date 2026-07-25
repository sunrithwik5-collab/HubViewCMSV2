const TVState = require('../models/TVState');
const Emergency = require('../models/Emergency');
const Announcement = require('../models/Announcement');
const Media = require('../models/Media');
const Playlist = require('../models/Playlist');
const Settings = require('../models/Settings');

// Build the same full-state payload the frontend has always received on
// 'stateSync', now assembled from MongoDB instead of the in-memory JSON cache.
async function buildStateSync() {
  const [tvState, emergency, announcement, media, playlists, settings] = await Promise.all([
    TVState.getSingleton(),
    Emergency.getSingleton(),
    Announcement.getSingleton(),
    Media.find().sort({ uploadedAt: 1 }),
    Playlist.find().sort({ createdAt: 1 }),
    Settings.getSingleton(),
  ]);

  return { tvState, emergency, announcement, media, playlists, settings };
}

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    buildStateSync()
      .then((state) => socket.emit('stateSync', state))
      .catch((e) => console.error('[Socket] Initial stateSync error:', e.message));

    // ── TV Control ────────────────────────────────────────────────────────
    socket.on('tv:play', async (data) => {
      try {
        const update = { playing: true };
        if (data?.videoUrl) update.currentVideo = data.videoUrl;
        if (data?.playlistId) update.currentPlaylistId = data.playlistId;
        const tvState = await TVState.findOneAndUpdate({ singleton: 'main' }, update, {
          upsert: true,
          new: true,
        });
        io.emit('tvStateUpdated', tvState);
        console.log('[TV] play', data);
      } catch (e) {
        console.error('[Socket] tv:play error:', e.message);
      }
    });

    socket.on('tv:pause', async () => {
      try {
        const tvState = await TVState.findOneAndUpdate(
          { singleton: 'main' },
          { playing: false },
          { upsert: true, new: true }
        );
        io.emit('tvStateUpdated', tvState);
        console.log('[TV] pause');
      } catch (e) {
        console.error('[Socket] tv:pause error:', e.message);
      }
    });

    socket.on('tv:stop', async () => {
      try {
        const tvState = await TVState.findOneAndUpdate(
          { singleton: 'main' },
          { playing: false, currentVideo: null, currentPlaylistId: null },
          { upsert: true, new: true }
        );
        io.emit('tvStateUpdated', tvState);
        console.log('[TV] stop');
      } catch (e) {
        console.error('[Socket] tv:stop error:', e.message);
      }
    });

    socket.on('tv:mute', async () => {
      try {
        const tvState = await TVState.findOneAndUpdate(
          { singleton: 'main' },
          { muted: true },
          { upsert: true, new: true }
        );
        io.emit('tvStateUpdated', tvState);
        console.log('[TV] mute');
      } catch (e) {
        console.error('[Socket] tv:mute error:', e.message);
      }
    });

    socket.on('tv:unmute', async () => {
      try {
        const tvState = await TVState.findOneAndUpdate(
          { singleton: 'main' },
          { muted: false },
          { upsert: true, new: true }
        );
        io.emit('tvStateUpdated', tvState);
        console.log('[TV] unmute');
      } catch (e) {
        console.error('[Socket] tv:unmute error:', e.message);
      }
    });

    socket.on('tv:playPlaylist', async (data) => {
      try {
        const { playlistId } = data || {};
        const playlist = await Playlist.findOne({ id: playlistId });
        if (!playlist) return;

        const tvState = await TVState.findOneAndUpdate(
          { singleton: 'main' },
          { playing: true, currentPlaylistId: playlistId, currentVideo: null },
          { upsert: true, new: true }
        );

        await Playlist.updateMany({ id: { $ne: playlistId } }, { active: false });
        playlist.active = true;
        await playlist.save();

        const allPlaylists = await Playlist.find().sort({ createdAt: 1 });
        io.emit('tvStateUpdated', tvState);
        io.emit('playlist:updated', allPlaylists);
        console.log('[TV] playPlaylist', playlistId);
      } catch (e) {
        console.error('[Socket] tv:playPlaylist error:', e.message);
      }
    });

    // ── Announcements ─────────────────────────────────────────────────────
    socket.on('announcement:publish', async (data) => {
      try {
        const announcement = await Announcement.findOneAndUpdate(
          { singleton: 'main' },
          {
            active: true,
            title: (data?.title || 'Announcement').trim(),
            content: (data?.content || '').trim(),
            type: (data?.type || 'General').trim(),
          },
          { upsert: true, new: true }
        );
        io.emit('announcement:publish', announcement);
        console.log('[Ann] published:', announcement.title);
      } catch (e) {
        console.error('[Socket] announcement:publish error:', e.message);
      }
    });

    socket.on('announcement:clear', async () => {
      try {
        await Announcement.findOneAndUpdate(
          { singleton: 'main' },
          { active: false, title: '', content: '', type: '' },
          { upsert: true, new: true }
        );
        io.emit('announcement:clear');
        console.log('[Ann] cleared');
      } catch (e) {
        console.error('[Socket] announcement:clear error:', e.message);
      }
    });

    // ── Emergency ─────────────────────────────────────────────────────────
    socket.on('emergency:start', async (data) => {
      try {
        const emergency = await Emergency.findOneAndUpdate(
          { singleton: 'main' },
          {
            active: true,
            code: (data?.code || 'Emergency Alert').trim(),
            startTime: new Date(),
            triggeredBy: (data?.triggeredBy || 'Admin').trim(),
          },
          { upsert: true, new: true }
        );
        io.emit('emergency:start', emergency);
        console.log('[Emergency] started:', emergency.code);
      } catch (e) {
        console.error('[Socket] emergency:start error:', e.message);
      }
    });

    socket.on('emergency:cancel', async () => {
      try {
        await Emergency.findOneAndUpdate(
          { singleton: 'main' },
          { active: false, code: null, startTime: null, triggeredBy: null },
          { upsert: true, new: true }
        );
        io.emit('emergency:cancel');
        console.log('[Emergency] cancelled');
      } catch (e) {
        console.error('[Socket] emergency:cancel error:', e.message);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);
    });

    // Allow clients to request a full state sync
    socket.on('stateSync', async () => {
      try {
        const state = await buildStateSync();
        socket.emit('stateSync', state);
      } catch (e) {
        console.error('[Socket] stateSync error:', e.message);
      }
    });
  });
};
