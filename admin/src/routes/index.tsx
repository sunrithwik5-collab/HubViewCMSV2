import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Tv, HardDrive, ListMusic, PlayCircle, Film, Siren, Megaphone,
  Server, Wifi, MapPin, Phone, ArrowUpRight, Eye, Activity,
  Power, PowerOff,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";
import { socket } from "@/lib/socket";
import { media as mediaApi, playlists as playlistsApi, settings as settingsApi, type MediaItem, type Playlist, type Settings } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Dashboard — 4S Hospital CMS" }] }),
  component: Dashboard,
});

interface TvState {
  playing: boolean;
  muted: boolean;
  currentVideo: string | null;
  currentPlaylistId: string | null;
}

interface EmergencyState {
  active: boolean;
  code: string | null;
}

interface AnnouncementState {
  active: boolean;
  title: string;
}

function Dashboard() {
  const [tvState, setTvState] = useState<TvState>({ playing: false, muted: false, currentVideo: null, currentPlaylistId: null });
  const [emergency, setEmergency] = useState<EmergencyState>({ active: false, code: null });
  const [announcement, setAnnouncement] = useState<AnnouncementState>({ active: false, title: "" });
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [connected, setConnected] = useState(socket.connected);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load initial data
    Promise.all([
      mediaApi.list(),
      playlistsApi.list(),
      settingsApi.get(),
    ]).then(([med, pls, sett]) => {
      setMedia(med);
      setPlaylists(pls);
      setSettings(sett);
    }).catch(console.error).finally(() => setLoading(false));

    // Socket listeners
    const onSync = (data: any) => {
      if (data.tvState) setTvState(data.tvState);
      if (data.emergency) setEmergency(data.emergency);
      if (data.announcement) setAnnouncement(data.announcement);
      if (data.media) setMedia(data.media);
      if (data.playlists) setPlaylists(data.playlists);
      if (data.settings) setSettings(data.settings);
      setLoading(false);
    };

    socket.on("stateSync", onSync);
    socket.on("tvStateUpdated", setTvState);
    socket.on("emergency:start", setEmergency);
    socket.on("emergency:cancel", () => setEmergency({ active: false, code: null }));
    socket.on("announcement:publish", setAnnouncement);
    socket.on("announcement:clear", () => setAnnouncement({ active: false, title: "" }));
    socket.on("media:updated", setMedia);
    socket.on("playlist:updated", setPlaylists);
    socket.on("settings:updated", setSettings);
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    return () => {
      socket.off("stateSync", onSync);
      socket.off("tvStateUpdated");
      socket.off("emergency:start");
      socket.off("emergency:cancel");
      socket.off("announcement:publish");
      socket.off("announcement:clear");
      socket.off("media:updated");
      socket.off("playlist:updated");
      socket.off("settings:updated");
      socket.off("connect");
      socket.off("disconnect");
    };
  }, []);

  const activePlaylist = playlists.find(p => p.id === tvState.currentPlaylistId) || playlists.find(p => p.active);
  const totalStorageBytes = media.reduce((sum, m) => sum + m.size, 0);
  const totalStorageMB = (totalStorageBytes / (1024 * 1024)).toFixed(0);
  const storagePercent = Math.min(100, Math.round((totalStorageBytes / (500 * 1024 * 1024 * 1024)) * 100)); // 500 GB cap

  const handleQuickPlay = () => {
    socket.emit("tv:play", {});
    toast.success("Starting playback on display");
  };

  const handleQuickStop = () => {
    socket.emit("tv:stop");
    toast.info("Playback stopped");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back${settings ? `, ${settings.hospitalName.split(" ")[0]}` : ""}`}
        description="Real-time control center for all hospital signage, playlists, announcements and connected displays."
        actions={
          <>
            <Badge
              variant={connected ? "secondary" : "destructive"}
              className="h-9 px-4 rounded-lg text-[12px]"
            >
              <span className={`mr-2 h-1.5 w-1.5 rounded-full bg-current ${connected ? "animate-pulse" : ""}`} />
              {connected ? "Server Connected" : "Server Offline"}
            </Badge>
            <Button
              className="rounded-lg h-9 gradient-primary text-white border-0 shadow-elegant"
              onClick={() => { socket.emit("stateSync"); toast.success("Synced with server"); }}
            >
              <Activity className="h-4 w-4 mr-2" />Sync Status
            </Button>
          </>
        }
      />

      {/* Emergency banner */}
      {emergency.active && (
        <Card className="rounded-2xl overflow-hidden border-destructive/50 animate-pulse">
          <div className="bg-gradient-to-r from-destructive to-red-700 p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Siren className="h-6 w-6 animate-pulse" />
              <div>
                <p className="font-bold">EMERGENCY ACTIVE: {emergency.code}</p>
                <p className="text-sm text-white/80">Broadcasting on display</p>
              </div>
            </div>
            <Button
              size="sm"
              className="bg-white text-destructive hover:bg-white/90"
              onClick={() => { socket.emit("emergency:cancel"); toast.success("Emergency cancelled"); }}
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Hero card — now playing */}
      <Card className="overflow-hidden border-0 shadow-elegant rounded-2xl">
        <div className="gradient-hero p-6 lg:p-8 text-white relative">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div>
              <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/20 mb-3">
                {tvState.playing ? "LIVE BROADCAST" : "STANDBY"}
              </Badge>
              <h2 className="text-2xl lg:text-3xl font-bold">
                {tvState.playing
                  ? (activePlaylist?.name || "Now Playing")
                  : "No Active Broadcast"}
              </h2>
              <p className="text-white/80 mt-1 text-sm">
                {tvState.playing
                  ? `Display is active · ${activePlaylist ? `${activePlaylist.tracks.length} videos` : "Direct video"}`
                  : "Start a playlist or play a video from the TV Controls"}
              </p>
              {announcement.active && (
                <div className="mt-3 flex items-center gap-2 text-[12px] bg-white/10 rounded-lg px-3 py-1.5 w-fit">
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>Announcement active: {announcement.title}</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {tvState.playing ? (
                <Button className="bg-white text-destructive hover:bg-white/90 rounded-lg shadow-lg h-10" onClick={handleQuickStop}>
                  <PowerOff className="h-4 w-4 mr-2" />Stop
                </Button>
              ) : (
                <Button className="bg-white text-primary hover:bg-white/90 rounded-lg shadow-lg h-10" onClick={handleQuickPlay}>
                  <PlayCircle className="h-4 w-4 mr-2" />Quick Play
                </Button>
              )}
              <Link to="/tvs">
                <Button variant="outline" className="border-white/40 text-white hover:bg-white/10 hover:text-white rounded-lg h-10 bg-white/10">
                  TV Controls
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* Stat grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Display Status",
            value: tvState.playing ? "On Air" : "Standby",
            sub: tvState.muted ? "Audio muted" : "Audio active",
            icon: Tv,
            tone: tvState.playing ? "success" : "muted-foreground",
            badge: tvState.playing ? "Live" : "Idle",
          },
          {
            label: "Videos Uploaded",
            value: String(media.length),
            sub: `${totalStorageMB} MB stored`,
            icon: Film,
            tone: "primary",
            progress: storagePercent,
          },
          {
            label: "Playlists",
            value: String(playlists.length),
            sub: activePlaylist ? `Active: ${activePlaylist.name}` : "None active",
            icon: ListMusic,
            tone: "secondary",
          },
          {
            label: "Emergency",
            value: emergency.active ? "ACTIVE" : "All Clear",
            sub: emergency.active ? `Code: ${emergency.code}` : "No active alerts",
            icon: Siren,
            tone: emergency.active ? "destructive" : "success",
          },
        ].map((s) => (
          <Card key={s.label} className="rounded-2xl border-border/60 shadow-soft hover:shadow-elegant transition-all hover:-translate-y-0.5 group">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center bg-${s.tone}/10`}>
                  <s.icon className={`h-5 w-5 text-${s.tone}`} />
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mt-4">{s.label}</p>
              <p className="text-xl font-bold mt-1 truncate">{s.value}</p>
              <p className="text-[11.5px] text-muted-foreground mt-0.5">{s.sub}</p>
              {s.progress != null && <Progress value={s.progress} className="h-1.5 mt-3" />}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick actions + info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quick actions */}
        <Card className="lg:col-span-2 rounded-2xl shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: "TV Controls", to: "/tvs", icon: Tv, desc: "Play, stop, mute" },
              { label: "Upload Video", to: "/media", icon: Film, desc: "Add to library" },
              { label: "Playlists", to: "/playlists", icon: ListMusic, desc: "Build & broadcast" },
              { label: "Announcement", to: "/announcements", icon: Megaphone, desc: "Publish message" },
              { label: "Emergency", to: "/emergency", icon: Siren, desc: "Trigger alert" },
              { label: "Settings", to: "/settings", icon: Server, desc: "Configure system" },
            ].map((a) => (
              <Link key={a.to} to={a.to}>
                <div className="rounded-xl border border-border p-4 hover:bg-muted/40 hover:border-primary/40 transition-all cursor-pointer group">
                  <a.icon className="h-6 w-6 text-primary mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-[13px] font-semibold">{a.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{a.desc}</p>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Hospital Info */}
        <Card className="rounded-2xl shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">System Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {settings && (
              <div className="rounded-xl gradient-primary p-4 text-white">
                <p className="text-[11px] uppercase tracking-wider opacity-80 font-semibold">Facility</p>
                <p className="text-sm font-bold mt-1">{settings.hospitalName}</p>
              </div>
            )}
            {[
              { i: MapPin, l: "Address", v: settings?.address || "—" },
              { i: Phone, l: "Reception", v: settings?.phone || "—" },
              { i: Siren, l: "Emergency", v: settings?.emergency || "—" },
              { i: Server, l: "Backend", v: connected ? "localhost:3000 · Online" : "Disconnected" },
              { i: Wifi, l: "Socket", v: connected ? `Connected · ${socket.id?.slice(0, 8)}…` : "Reconnecting…" },
            ].map((r) => (
              <div key={r.l} className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <r.i className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground font-semibold">{r.l}</p>
                  <p className="text-[12px] font-medium truncate">{r.v}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Media + Playlists summary */}
      {(media.length > 0 || playlists.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent media */}
          <Card className="rounded-2xl shadow-soft">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Recent Uploads</CardTitle>
              <Link to="/media">
                <Button variant="ghost" className="text-primary h-8">
                  View all <ArrowUpRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {media.slice(0, 4).map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-5 py-3 border-t border-border hover:bg-muted/40">
                  <div className="h-9 w-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Film className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold truncate">{m.name}</p>
                    <p className="text-[11px] text-muted-foreground">{m.sizeFormatted}</p>
                  </div>
                </div>
              ))}
              {media.length === 0 && (
                <div className="p-6 text-center text-muted-foreground text-sm">
                  No videos uploaded yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Playlists */}
          <Card className="rounded-2xl shadow-soft">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Playlists</CardTitle>
              <Link to="/playlists">
                <Button variant="ghost" className="text-primary h-8">
                  Manage <ArrowUpRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {playlists.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center gap-3 px-5 py-3 border-t border-border hover:bg-muted/40">
                  <div className="h-9 w-9 rounded-lg bg-secondary/10 flex items-center justify-center shrink-0">
                    <ListMusic className="h-4 w-4 text-secondary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold truncate">{p.name}</p>
                    <p className="text-[11px] text-muted-foreground">{p.tracks.length} videos</p>
                  </div>
                  {p.active && (
                    <Badge className="bg-success/90 text-success-foreground border-0 text-[10px]">Live</Badge>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0"
                    onClick={() => {
                      socket.emit("tv:playPlaylist", { playlistId: p.id });
                      toast.success(`Playing: ${p.name}`);
                    }}
                    disabled={p.tracks.length === 0}
                  >
                    <PlayCircle className="h-4 w-4 text-primary" />
                  </Button>
                </div>
              ))}
              {playlists.length === 0 && (
                <div className="p-6 text-center text-muted-foreground text-sm">
                  No playlists created yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
