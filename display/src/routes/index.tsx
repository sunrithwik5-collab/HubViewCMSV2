import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Megaphone, Siren, Film, Tv2 } from "lucide-react";
import { Stage } from "@/components/tv/Stage";
import { Brand } from "@/components/tv/Brand";
import { Clock } from "@/components/tv/Clock";
import { Ticker } from "@/components/tv/Ticker";
import { socket, BACKEND_URL } from "@/lib/socket";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hospital Signage · HubView Display" },
      { name: "description", content: "Hospital digital signage display — powered by HubView." },
    ],
  }),
  component: DisplayMain,
});

interface TvState {
  playing: boolean;
  muted: boolean;
  currentVideo: string | null;
  currentPlaylistId: string | null;
}

interface AnnouncementState {
  active: boolean;
  title: string;
  content: string;
  type: string;
}

interface EmergencyState {
  active: boolean;
  code: string | null;
  startTime: string | null;
  triggeredBy: string | null;
}

interface PlaylistTrack {
  id: string;
  mediaId: string;
  name: string;
  url: string;
  filename: string;
}

interface Playlist {
  id: string;
  name: string;
  tracks: PlaylistTrack[];
  active: boolean;
}

const defaultTicker = [
  "Welcome to 4S Multi-Specialty Hospital",
  "Visiting hours: 10 AM – 8 PM daily",
  "Free Wi-Fi: 4S-Guest · No password required",
  "Pharmacy open 24/7 at the Ground Floor lobby",
  "Emergency: +91 422 4567 911",
];

function DisplayMain() {
  const [tvState, setTvState] = useState<TvState>({ playing: false, muted: false, currentVideo: null, currentPlaylistId: null });
  const [announcement, setAnnouncement] = useState<AnnouncementState>({ active: false, title: "", content: "", type: "" });
  const [emergency, setEmergency] = useState<EmergencyState>({ active: false, code: null, startTime: null, triggeredBy: null });
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [trackIdx, setTrackIdx] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const emergencySound = useRef<HTMLAudioElement | null>(null);
const announcementSound = useRef<HTMLAudioElement | null>(null);
const playlistSound = useRef<HTMLAudioElement | null>(null);

  // Derive current playlist and track
  const activePlaylist = playlists.find(p => p.id === tvState.currentPlaylistId);
  const currentTrack = activePlaylist?.tracks[trackIdx];

  // Determine video src
  //below the old code i changed because it has the old link url got to change it to the cloudinary
 /* const videoSrc = (() => {
    if (currentTrack) return `${BACKEND_URL}${currentTrack.url}`;
    if (tvState.currentVideo) return `${BACKEND_URL}${tvState.currentVideo}`;
    return null;
  })(); */
  const videoSrc = (() => {
  if (currentTrack) {
    return currentTrack.url.startsWith("http")
      ? currentTrack.url
      : `${BACKEND_URL}${currentTrack.url}`;
  }

  if (tvState.currentVideo) {
    return tvState.currentVideo.startsWith("http")
      ? tvState.currentVideo
      : `${BACKEND_URL}${tvState.currentVideo}`;
  }

  return null;
})();

  useEffect(() => {
    emergencySound.current = new Audio("/sounds/emergency.mp3");
announcementSound.current = new Audio("/sounds/announcement.mp3");

// Emergency should keep playing until cancelled
emergencySound.current.loop = true;
emergencySound.current.preload = "auto";
emergencySound.current.volume = 1;

// Announcement plays once
announcementSound.current.loop = false;
announcementSound.current.preload = "auto";
announcementSound.current.volume = 0.7;
    const onSync = (data: any) => {
      if (data.tvState) setTvState(data.tvState);
      if (data.announcement) setAnnouncement(data.announcement);
      if (data.emergency) setEmergency(data.emergency);
      if (data.playlists) setPlaylists(data.playlists);
    };

    const onTvState = (state: TvState) => {
      setTvState(state);
      setTrackIdx(0);
    };

    const onAnnouncementPublish = (data: AnnouncementState) => {
  if (announcementSound.current) {
    announcementSound.current.pause();
    announcementSound.current.currentTime = 0;
    announcementSound.current.play().catch(() => {});
  }

  // Lower advertisement volume
  if (videoRef.current) {
    videoRef.current.volume = 0.2;
  }

  setAnnouncement(data);
};
    const onAnnouncementClear = () => {
  if (videoRef.current) {
    videoRef.current.volume = 1;
  }

  setAnnouncement({
    active: false,
    title: "",
    content: "",
    type: "",
  });
};

    const onEmergencyStart = (data: EmergencyState) => {
  console.log("Emergency event received");

  if (emergencySound.current) {
    emergencySound.current.pause();
    emergencySound.current.currentTime = 0;
    emergencySound.current.play().catch(() => {});
  }

  if (videoRef.current) {
    videoRef.current.pause();
  }

  setEmergency({
    ...data,
    active: true,
  });
};

    const onEmergencyCancel = () => {
  if (emergencySound.current) {
    emergencySound.current.pause();
    emergencySound.current.currentTime = 0;
  }

  setEmergency({
    active: false,
    code: null,
    startTime: null,
    triggeredBy: null,
  });

  if (videoRef.current && tvState.playing) {
    videoRef.current.play().catch(() => {});
  }
};

    const onPlaylists = (pls: Playlist[]) => setPlaylists(pls);

    socket.on("stateSync", onSync);
    socket.on("tvStateUpdated", onTvState);
    socket.on("announcement:publish", onAnnouncementPublish);
    socket.on("announcement:clear", onAnnouncementClear);
    socket.on("emergency:start", onEmergencyStart);
    socket.on("emergency:cancel", onEmergencyCancel);
    socket.on("playlist:updated", onPlaylists);

    return () => {
      socket.off("stateSync", onSync);
      socket.off("tvStateUpdated", onTvState);
      socket.off("announcement:publish", onAnnouncementPublish);
      socket.off("announcement:clear", onAnnouncementClear);
      socket.off("emergency:start", onEmergencyStart);
      socket.off("emergency:cancel", onEmergencyCancel);
      socket.off("playlist:updated", onPlaylists);
    };
  }, []);

  // Sync mute state to video element
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = tvState.muted;
    }
  }, [tvState.muted]);

  // Play/pause when tvState changes
  useEffect(() => {
    if (!videoRef.current || !videoSrc) return;
    if (tvState.playing) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [tvState.playing, videoSrc]);

  // Auto-advance and loop playlist tracks when video ends
  const handleVideoEnded = () => {
    if (activePlaylist && activePlaylist.tracks.length > 0) {
      setTrackIdx((i) => (i + 1) % activePlaylist.tracks.length);
    }
  };

  const tickerItems = announcement.active && announcement.content
    ? [announcement.title, announcement.content, ...defaultTicker]
    : defaultTicker;

  return (
    <Stage label="Loading HubView Display">
      <div className="h-screen flex flex-col overflow-hidden">
        {/* Emergency Overlay */}
        <AnimatePresence>
          {emergency.active && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-red-900/95 flex flex-col items-center justify-center text-white"
            >
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="mb-8"
              >
                <Siren className="h-32 w-32 text-red-200" />
              </motion.div>
              <div className="text-[10px] uppercase tracking-[0.5em] text-red-300 mb-4 font-semibold">
                EMERGENCY ALERT · ALL PERSONNEL
              </div>
              <h1 className="font-display text-7xl font-black text-center tracking-tight mb-6">
                {emergency.code}
              </h1>
              <p className="text-2xl text-red-200 text-center max-w-2xl">
                Please follow instructions from hospital staff and emergency personnel.
              </p>
              {emergency.startTime && (
                <p className="text-red-300 mt-6 text-sm">
                  Alert triggered at {new Date(emergency.startTime).toLocaleTimeString()}
                </p>
              )}
              <div
                className="absolute inset-0 pointer-events-none opacity-10 animate-pulse"
                style={{ backgroundImage: "repeating-linear-gradient(45deg, white, white 20px, transparent 20px, transparent 40px)" }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <header className="glass-soft mx-8 mt-4 flex items-center justify-between rounded-2xl px-8 py-4 shrink-0">
          <Brand />
          <div className="flex items-center gap-3">
            <div className="glass-soft flex items-center gap-2 rounded-full px-4 py-2 text-xs uppercase tracking-[0.3em] text-muted-foreground">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              Live
            </div>
          </div>
          <Clock />
        </header>

        {/* Main Video Area */}
        <main className="relative mx-8 mt-4 flex-1 min-h-0 overflow-hidden rounded-3xl border border-white/10 shadow-elevated bg-black">
          {!emergency.active && videoSrc && tvState.playing ? (
  <video
    ref={videoRef}
    key={videoSrc}
    src={videoSrc}
    autoPlay
    playsInline
    muted={tvState.muted}
    onEnded={handleVideoEnded}
    className="w-full h-full object-contain"
  />
) : !emergency.active ? (
  <div className="w-full h-full flex flex-col items-center justify-center text-white/20">
    <Tv2 className="h-32 w-32 mb-6" strokeWidth={0.8} />
    <p className="text-2xl font-light tracking-widest uppercase">Standby</p>
    <p className="text-sm mt-3 text-white/10">
      Waiting for broadcast signal…
    </p>
  </div>
) : null}

          {/* On Air badge */}
          {!emergency.active && tvState.playing && (currentTrack || tvState.currentVideo) && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="absolute top-6 left-6 glass-panel flex items-center gap-3 rounded-full px-5 py-2 text-xs uppercase tracking-[0.35em]"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-destructive" />
              </span>
              On Air
            </motion.div>
          )}

          {/* Playlist track info */}
          {!emergency.active && activePlaylist && currentTrack && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-6 left-6 right-6 glass-panel rounded-2xl p-4 flex items-center gap-4"
            >
              <div className="h-10 w-10 rounded-lg bg-primary/30 flex items-center justify-center shrink-0">
                <Film className="h-5 w-5 text-primary-glow" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Now Playing · {activePlaylist.name}</p>
                <p className="text-base font-semibold truncate mt-0.5">{currentTrack.name}</p>
              </div>
              <span className="text-xs text-muted-foreground shrink-0">
                {trackIdx + 1} / {activePlaylist.tracks.length}
              </span>
            </motion.div>
          )}
        </main>

        {/* Announcement Banner */}
        <AnimatePresence>
          {announcement.active && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="mx-8 mt-3 shrink-0 glass-panel rounded-2xl px-8 py-3 flex items-center gap-4 border border-primary/20"
            >
              <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                <Megaphone className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs uppercase tracking-wider text-primary font-semibold">{announcement.type || "Announcement"}</p>
                <p className="text-base font-semibold truncate">{announcement.title}</p>
                {announcement.content && (
                  <p className="text-sm text-muted-foreground truncate mt-0.5">{announcement.content}</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ticker Footer */}
        <footer className="mx-8 mt-3 mb-4 shrink-0">
          <Ticker
            items={tickerItems}
            label={announcement.active ? "Announcement" : "Announcements"}
            tone={announcement.active ? "accent" : "primary"}
          />
        </footer>
      </div>
    </Stage>
  );
}
