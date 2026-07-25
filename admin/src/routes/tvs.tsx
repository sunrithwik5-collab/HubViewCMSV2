import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Tv, Play, Pause, Square, Volume2, VolumeX, RotateCcw, RefreshCw, Siren,
  MapPin, Clock, Wifi, Power, PowerOff, Monitor, ListMusic,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";
import { socket } from "@/lib/socket";
import { tv as tvApi, playlists as playlistsApi, type Playlist } from "@/lib/api";

export const Route = createFileRoute("/tvs")({
  head: () => ({ meta: [{ title: "TV Management — 4S Hospital CMS" }] }),
  component: TvManagement,
});

function TvManagement() {
  const [tvState, setTvState] = useState({
    playing: false,
    muted: false,
    currentVideo: null as string | null,
    currentPlaylistId: null as string | null,
  });
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [volume, setVolume] = useState(70);
  const [connected, setConnected] = useState(socket.connected);

  // Load initial state
  useEffect(() => {
    tvApi.getState().then((s) => {
      setTvState({
        playing: s.playing,
        muted: s.muted,
        currentVideo: s.currentVideo,
        currentPlaylistId: s.currentPlaylistId,
      });
    }).catch(console.error);

    playlistsApi.list().then(setPlaylists).catch(console.error);

    // Socket listeners
    const onState = (s: typeof tvState) => setTvState(s);
    const onPlaylists = (p: Playlist[]) => setPlaylists(p);
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onSync = (data: any) => {
      if (data.tvState) setTvState(data.tvState);
      if (data.playlists) setPlaylists(data.playlists);
    };

    socket.on("tvStateUpdated", onState);
    socket.on("playlist:updated", onPlaylists);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("stateSync", onSync);

    return () => {
      socket.off("tvStateUpdated", onState);
      socket.off("playlist:updated", onPlaylists);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("stateSync", onSync);
    };
  }, []);

  const handlePlay = () => {
    socket.emit("tv:play", {});
    toast.success("Playback started on display");
  };

  const handlePause = () => {
    socket.emit("tv:pause");
    toast.info("Playback paused");
  };

  const handleStop = () => {
    socket.emit("tv:stop");
    toast.info("Playback stopped");
  };

  const handleMute = () => {
    if (tvState.muted) {
      socket.emit("tv:unmute");
      toast.success("Display unmuted");
    } else {
      socket.emit("tv:mute");
      toast.info("Display muted");
    }
  };

  const handlePlayPlaylist = (playlistId: string, name: string) => {
    socket.emit("tv:playPlaylist", { playlistId });
    toast.success(`Playing playlist: ${name}`);
  };

  const handleSync = () => {
    socket.emit("stateSync");
    toast.success("Sync requested");
  };

  const activePlaylist = playlists.find(p => p.id === tvState.currentPlaylistId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Devices"
        title="TV Management"
        description="Monitor and control your connected display."
        actions={
          <div className="flex items-center gap-2">
            <Badge
              variant={connected ? "secondary" : "destructive"}
              className="h-7"
            >
              <span className={`mr-1.5 h-1.5 w-1.5 rounded-full bg-current ${connected ? "animate-pulse" : ""}`} />
              {connected ? "Server Online" : "Server Offline"}
            </Badge>
            <Button variant="outline" className="h-9 rounded-lg" onClick={handleSync}>
              <RefreshCw className="h-4 w-4 mr-2" />Sync
            </Button>
          </div>
        }
      />

      {/* Main TV Control Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="rounded-2xl overflow-hidden shadow-elegant">
          <div className={`aspect-video relative ${tvState.playing ? "bg-gradient-to-br from-primary to-primary-glow" : "bg-muted"}`}>
            {tvState.playing ? (
              <>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Monitor className="h-20 w-20 text-white/20" />
                </div>
                <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-md rounded-xl p-3">
                  <p className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">Now Playing</p>
                  <p className="text-[14px] text-white font-semibold truncate mt-0.5">
                    {activePlaylist?.name || tvState.currentVideo || "Live Broadcast"}
                  </p>
                </div>
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                <Tv className="h-16 w-16 mb-3 opacity-30" />
                <p className="text-sm font-semibold">Display Standby</p>
                <p className="text-xs text-muted-foreground mt-1">Press Play to start broadcast</p>
              </div>
            )}

            <div className="absolute top-3 left-3">
              <Badge className={`border-0 ${tvState.playing ? "bg-success/90 text-success-foreground" : "bg-muted/90 text-muted-foreground"}`}>
                <span className={`mr-1.5 h-1.5 w-1.5 rounded-full bg-current ${tvState.playing ? "animate-pulse" : ""}`} />
                {tvState.playing ? "On Air" : "Standby"}
              </Badge>
            </div>
          </div>

          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 flex-1">
                <button onClick={handleMute} className="text-muted-foreground hover:text-foreground transition-colors">
                  {tvState.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5 text-primary" />}
                </button>
                <Slider
                  value={[tvState.muted ? 0 : volume]}
                  max={100}
                  className="flex-1"
                  onValueChange={(val) => setVolume(val[0])}
                  onValueCommit={(val) => {
                    setVolume(val[0]);
                    if (val[0] === 0) {
                      socket.emit("tv:mute");
                    } else {
                      socket.emit("tv:unmute");
                    }
                  }}
                />
                <span className="text-[12px] font-semibold tabular-nums w-10 text-right">{tvState.muted ? "0" : volume}%</span>
              </div>
            </div>

            {/* Playback Controls */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant={tvState.playing ? "secondary" : "default"}
                className={`rounded-xl h-12 ${!tvState.playing ? "gradient-primary text-white border-0" : ""}`}
                onClick={handlePlay}
              >
                <Play className="h-4 w-4 mr-1.5" />Play
              </Button>
              <Button variant="outline" className="rounded-xl h-12" onClick={handlePause} disabled={!tvState.playing}>
                <Pause className="h-4 w-4 mr-1.5" />Pause
              </Button>
              <Button variant="outline" className="rounded-xl h-12" onClick={handleStop}>
                <Square className="h-4 w-4 mr-1.5" />Stop
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="rounded-xl h-10" onClick={handleMute}>
                {tvState.muted
                  ? <><Volume2 className="h-4 w-4 mr-1.5" />Unmute</>
                  : <><VolumeX className="h-4 w-4 mr-1.5" />Mute</>
                }
              </Button>
              <Button
                variant="outline"
                className="rounded-xl h-10 text-destructive hover:text-destructive-foreground hover:bg-destructive"
                onClick={() => { socket.emit("emergency:start", { code: "Code Alert", triggeredBy: "Admin" }); toast.error("Emergency alert sent to display"); }}
              >
                <Siren className="h-4 w-4 mr-1.5" />SOS
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Playlists */}
        <Card className="rounded-2xl shadow-soft">
          <CardContent className="p-5">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground mb-4">Play a Playlist</p>
            {playlists.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <ListMusic className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No playlists yet. Create one in the Playlist Builder.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {playlists.map((pl) => (
                  <div
                    key={pl.id}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${tvState.currentPlaylistId === pl.id && tvState.playing ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"}`}
                  >
                    <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary/30 to-secondary/30 flex items-center justify-center">
                      <ListMusic className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold truncate">{pl.name}</p>
                      <p className="text-[11px] text-muted-foreground">{pl.tracks.length} videos</p>
                    </div>
                    {tvState.currentPlaylistId === pl.id && tvState.playing ? (
                      <Badge className="bg-success/90 text-success-foreground border-0 text-[10px]">
                        <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse mr-1.5" />Live
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg h-8"
                        onClick={() => handlePlayPlaylist(pl.id, pl.name)}
                        disabled={pl.tracks.length === 0}
                      >
                        <Play className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
