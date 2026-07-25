import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Plus, Play, Save, GripVertical, Trash2, Film, ListMusic,
  Pencil, Check, X, Upload,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";
import { playlists as playlistsApi, media as mediaApi, type Playlist, type MediaItem, type PlaylistTrack } from "@/lib/api";
import { socket } from "@/lib/socket";

export const Route = createFileRoute("/playlists")({
  head: () => ({ meta: [{ title: "Playlist Builder — 4S Hospital CMS" }] }),
  component: PlaylistsPage,
});

export default function PlaylistsPage() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showAddMedia, setShowAddMedia] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    try {
      const [pls, med] = await Promise.all([playlistsApi.list(), mediaApi.list()]);
      setPlaylists(pls);
      setMediaItems(med);
      if (!selectedId && pls.length > 0) setSelectedId(pls[0].id);
    } catch {
      toast.error("Failed to load playlists");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();

    const onPlaylists = (pls: Playlist[]) => setPlaylists(pls);
    const onMedia = (med: MediaItem[]) => setMediaItems(med);
    const onSync = (data: any) => {
      if (data.playlists) setPlaylists(data.playlists);
      if (data.media) setMediaItems(data.media);
    };

    socket.on("playlist:updated", onPlaylists);
    socket.on("media:updated", onMedia);
    socket.on("stateSync", onSync);

    return () => {
      socket.off("playlist:updated", onPlaylists);
      socket.off("media:updated", onMedia);
      socket.off("stateSync", onSync);
    };
  }, []);

  const selected = playlists.find((p) => p.id === selectedId);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      const pl = await playlistsApi.create(newName.trim(), newDesc.trim());
      setPlaylists((prev) => [...prev, pl]);
      setSelectedId(pl.id);
      setShowCreate(false);
      setNewName("");
      setNewDesc("");
      toast.success("Playlist created");
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this playlist?")) return;
    try {
      await playlistsApi.delete(id);
      const remaining = playlists.filter((p) => p.id !== id);
      setPlaylists(remaining);
      if (selectedId === id) setSelectedId(remaining[0]?.id || "");
      toast.success("Playlist deleted");
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    }
  };

  const handleRename = async () => {
    if (!renameId || !renameValue.trim()) return;
    try {
      const updated = await playlistsApi.update(renameId, { name: renameValue.trim() });
      setPlaylists((prev) => prev.map((p) => (p.id === renameId ? updated : p)));
      toast.success("Renamed");
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    }
    setRenameId(null);
  };

  const handleAddMedia = async (item: MediaItem) => {
    if (!selected) return;
    const track: PlaylistTrack = {
      id: `track_${Date.now()}`,
      mediaId: item.id,
      name: item.name,
      url: item.url,
      filename: item.filename,
    };
    const newTracks = [...selected.tracks, track];
    try {
      const updated = await playlistsApi.update(selected.id, { tracks: newTracks });
      setPlaylists((prev) => prev.map((p) => (p.id === selected.id ? updated : p)));
      toast.success(`Added: ${item.name}`);
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    }
  };

  const handleRemoveTrack = async (trackId: string) => {
    if (!selected) return;
    const newTracks = selected.tracks.filter((t) => t.id !== trackId);
    try {
      const updated = await playlistsApi.update(selected.id, { tracks: newTracks });
      setPlaylists((prev) => prev.map((p) => (p.id === selected.id ? updated : p)));
      toast.success("Track removed");
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    }
  };

  const handleDrop = async (target: number) => {
    if (dragIdx === null || dragIdx === target || !selected) return;
    const copy = [...selected.tracks];
    const [moved] = copy.splice(dragIdx, 1);
    copy.splice(target, 0, moved);
    setDragIdx(null);
    try {
      const updated = await playlistsApi.update(selected.id, { tracks: copy });
      setPlaylists((prev) => prev.map((p) => (p.id === selected.id ? updated : p)));
      toast.success("Tracks reordered");
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    }
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await playlistsApi.update(selected.id, { tracks: selected.tracks });
      toast.success("Playlist saved to server");
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handlePlay = () => {
    if (!selected) return;
    if (selected.tracks.length === 0) {
      toast.error("Add videos to this playlist first");
      return;
    }
    socket.emit("tv:playPlaylist", { playlistId: selected.id });
    toast.success(`Playing "${selected.name}" on display`);
  };

  const handleSetActive = async (id: string) => {
    try {
      await playlistsApi.setActive(id);
      toast.success("Playlist set as active broadcast");
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    }
  };

  const tones = [
    "from-primary to-primary-glow", "from-secondary to-secondary",
    "from-destructive to-destructive", "from-destructive to-secondary",
    "from-success to-primary", "from-secondary to-primary",
    "from-primary to-secondary", "from-primary-glow to-secondary",
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <ListMusic className="h-10 w-10 text-muted-foreground/40 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Playlist Builder"
        title="Playlists"
        description="Build and broadcast playlists to your hospital display in real time."
        actions={
          <Button
            className="h-9 rounded-lg gradient-primary text-white border-0 shadow-elegant"
            onClick={() => setShowCreate(true)}
          >
            <Plus className="h-4 w-4 mr-2" />Create Playlist
          </Button>
        }
      />

      {/* Playlist grid */}
      {playlists.length === 0 ? (
        <div className="text-center py-16">
          <ListMusic className="h-12 w-12 text-muted-foreground/40 mx-auto" />
          <p className="text-muted-foreground mt-4">No playlists yet. Create your first playlist.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {playlists.map((p, i) => (
            <Card
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`rounded-2xl overflow-hidden cursor-pointer shadow-soft hover:shadow-elegant transition-all hover:-translate-y-1 ${selectedId === p.id ? "ring-2 ring-primary" : ""}`}
            >
              <div className={`aspect-square bg-gradient-to-br ${tones[i % tones.length]} relative p-4 flex flex-col justify-between`}>
                <div className="flex items-start justify-between">
                  <ListMusic className="h-6 w-6 text-white/80" />
                  {p.active && (
                    <Badge className="bg-white/25 text-white border-0 backdrop-blur-sm text-[9.5px]">LIVE</Badge>
                  )}
                </div>
                <div
                  className="h-14 w-14 rounded-full bg-white shadow-xl flex items-center justify-center ml-auto hover:scale-110 transition-transform"
                  onClick={(e) => { e.stopPropagation(); handleSetActive(p.id); }}
                >
                  <Play className="h-6 w-6 text-primary ml-0.5" fill="currentColor" />
                </div>
              </div>
              <CardContent className="p-3.5">
                <p className="text-[13.5px] font-bold truncate">{p.name}</p>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">{p.desc || "No description"}</p>
                <div className="flex items-center justify-between mt-2.5 text-[10.5px] text-muted-foreground">
                  <span>{p.tracks.length} videos</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                    onClick={(e) => { e.stopPropagation(); handleDelete(p.id); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Selected playlist editor */}
      {selected && (
        <Card className="rounded-2xl shadow-elegant overflow-hidden">
          <div className={`bg-gradient-to-br ${tones[playlists.indexOf(selected) % tones.length]} p-6 text-white`}>
            <div className="flex flex-wrap items-end gap-6">
              <div className="h-28 w-28 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center shadow-2xl shrink-0">
                <ListMusic className="h-12 w-12 text-white/90" />
              </div>
              <div className="flex-1 min-w-0">
                <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/20 mb-2">PLAYLIST</Badge>
                {renameId === selected.id ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      className="h-10 text-white bg-white/20 border-white/30"
                      autoFocus
                      onKeyDown={(e) => e.key === "Enter" && handleRename()}
                    />
                    <Button size="icon" className="h-10 w-10 bg-white/20" onClick={handleRename}>
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button size="icon" className="h-10 w-10 bg-white/20" onClick={() => setRenameId(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <h2 className="text-3xl font-bold tracking-tight">{selected.name}</h2>
                )}
                <p className="text-white/85 mt-1 text-sm">{selected.desc}</p>
                <p className="text-white/70 text-[12px] mt-2">{selected.tracks.length} videos in queue</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  className="h-12 px-6 rounded-xl bg-white text-primary hover:bg-white/90 shadow-2xl font-semibold"
                  onClick={handlePlay}
                >
                  <Play className="h-5 w-5 mr-2" />Play on TV
                </Button>
              </div>
            </div>
          </div>

          {/* Action bar */}
          <div className="px-6 py-3 border-b border-border flex flex-wrap items-center gap-2 bg-muted/30">
            <Button
              size="sm"
              variant="outline"
              className="h-8 rounded-lg"
              onClick={() => { setRenameId(selected.id); setRenameValue(selected.name); }}
            >
              <Pencil className="h-3.5 w-3.5 mr-1.5" />Rename
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 rounded-lg"
              onClick={handleSave}
              disabled={saving}
            >
              <Save className="h-3.5 w-3.5 mr-1.5" />{saving ? "Saving…" : "Save"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 rounded-lg text-destructive hover:text-destructive"
              onClick={() => handleDelete(selected.id)}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" />Delete
            </Button>
            <div className="ml-auto">
              <Button
                size="sm"
                className="h-8 rounded-lg gradient-primary text-white border-0"
                onClick={() => setShowAddMedia(true)}
                disabled={mediaItems.length === 0}
              >
                <Upload className="h-3.5 w-3.5 mr-1.5" />Add Videos
              </Button>
            </div>
          </div>

          {/* Track list */}
          <CardContent className="p-0">
            {selected.tracks.length === 0 ? (
              <div className="p-10 text-center">
                <Film className="h-10 w-10 text-muted-foreground/30 mx-auto" />
                <p className="text-muted-foreground mt-3">No videos yet. Click "Add Videos" to build your playlist.</p>
              </div>
            ) : (
              selected.tracks.map((t, i) => (
                <div
                  key={t.id}
                  draggable
                  onDragStart={() => setDragIdx(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(i)}
                  className={`flex items-center gap-3 px-6 py-3 border-b border-border/60 hover:bg-muted/40 transition-colors ${dragIdx === i ? "opacity-40" : ""}`}
                >
                  <button className="text-muted-foreground/60 hover:text-foreground cursor-grab active:cursor-grabbing shrink-0">
                    <GripVertical className="h-4 w-4" />
                  </button>
                  <span className="text-[12px] text-muted-foreground tabular-nums w-6">{i + 1}</span>
                  <div className="h-10 w-14 rounded-lg bg-gradient-to-br from-primary/30 to-secondary/30 flex items-center justify-center shrink-0">
                    <Film className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <p className="text-[13px] font-medium flex-1 truncate">{t.name}</p>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => handleRemoveTrack(t.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Create Playlist Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Create New Playlist</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Name</label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Morning Health Tips"
                className="mt-1.5 h-10 rounded-lg"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Description</label>
              <Input
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Brief description…"
                className="mt-1.5 h-10 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button className="gradient-primary text-white border-0" onClick={handleCreate}>Create</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Media Dialog */}
      <Dialog open={showAddMedia} onOpenChange={setShowAddMedia}>
        <DialogContent className="max-w-2xl rounded-2xl">
          <DialogHeader><DialogTitle>Add Videos to "{selected?.name}"</DialogTitle></DialogHeader>
          {mediaItems.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <Film className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p>No videos in the library. Upload videos first.</p>
            </div>
          ) : (
            <div className="max-h-[60vh] overflow-y-auto space-y-2">
              {mediaItems.map((item, i) => {
                const alreadyAdded = selected?.tracks.some((t) => t.mediaId === item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${alreadyAdded ? "opacity-50 border-border" : "border-border hover:bg-muted/40 cursor-pointer"}`}
                    onClick={() => { if (!alreadyAdded) { handleAddMedia(item); } }}
                  >
                    <div className={`h-10 w-14 rounded-lg bg-gradient-to-br ${tones[i % tones.length]} flex items-center justify-center shrink-0`}>
                      <Film className="h-4 w-4 text-white/70" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium truncate">{item.name}</p>
                      <p className="text-[11px] text-muted-foreground">{item.sizeFormatted}</p>
                    </div>
                    {alreadyAdded ? (
                      <Badge variant="secondary" className="text-[10px]">Added</Badge>
                    ) : (
                      <Button size="sm" variant="outline" className="rounded-lg h-8">
                        <Plus className="h-3.5 w-3.5 mr-1" />Add
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setShowAddMedia(false)}>Done</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
