import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import {
  Upload, Search, Grid3x3, List, Film, Clock, HardDrive, Calendar,
  X, Check, Pencil, Trash2, Play, MoreVertical, Download, FileVideo,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";
import { media as mediaApi, type MediaItem, BACKEND_URL } from "@/lib/api";
import { socket } from "@/lib/socket";

export const Route = createFileRoute("/media")({
  head: () => ({ meta: [{ title: "Media Library — 4S Hospital CMS" }] }),
  component: MediaLibrary,
});

const tones = [
  "from-primary to-primary-glow",
  "from-secondary to-secondary",
  "from-success to-primary",
  "from-primary to-secondary",
  "from-secondary to-primary",
  "from-primary-glow to-secondary",
];

function MediaLibrary() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMedia = () => {
    mediaApi.list()
      .then(setItems)
      .catch(() => toast.error("Failed to load media library"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMedia();

    const onUpdate = (updated: MediaItem[]) => setItems(updated);
    socket.on("media:updated", onUpdate);
    socket.on("stateSync", (data: any) => {
      if (data.media) setItems(data.media);
    });

    return () => {
      socket.off("media:updated", onUpdate);
    };
  }, []);

  const filtered = items.filter((v) =>
    v.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      toast.error("Only video files are supported");
      return;
    }

    setUploadName(file.name);
    setUploadProgress(0);
    toast.info(`Uploading: ${file.name}`);

    try {
      await mediaApi.upload(file, (pct) => setUploadProgress(pct));
      toast.success("Upload completed!");
      loadMedia();
    } catch (err: any) {
      toast.error(`Upload failed: ${err.message}`);
    } finally {
      setUploadName(null);
      setUploadProgress(0);
    }

    // Reset file input so same file can be re-selected
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDelete = async (item: MediaItem) => {
    if (!confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    try {
      await mediaApi.delete(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      toast.success(`Deleted: ${item.name}`);
    } catch (err: any) {
      toast.error(`Delete failed: ${err.message}`);
    }
  };

  const handleRename = (item: MediaItem) => {
    setRenameId(item.id);
    setRenameValue(item.name);
  };

  const saveRename = async () => {
    if (!renameId || !renameValue.trim()) return;
    try {
      const updated = await mediaApi.rename(renameId, renameValue.trim());
      setItems((prev) => prev.map((i) => (i.id === renameId ? updated : i)));
      toast.success("Renamed successfully");
    } catch (err: any) {
      toast.error(`Rename failed: ${err.message}`);
    }
    setRenameId(null);
  };

  const handlePlayOnTV = (item: MediaItem) => {
    socket.emit("tv:play", { videoUrl: item.url });
    toast.success(`Now playing "${item.name}" on display`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <Film className="h-12 w-12 text-muted-foreground/40 mx-auto animate-pulse" />
          <p className="text-muted-foreground mt-4">Loading media library…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Media Library"
        title="Video Library"
        description="Upload, manage and broadcast video content to your hospital display."
        actions={
          <>
            <Button
              className="h-9 rounded-lg gradient-primary text-white border-0 shadow-elegant"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4 mr-2" />Upload Video
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={handleFileSelect}
            />
          </>
        }
      />

      {/* Upload progress */}
      {uploadName && (
        <Card className="rounded-2xl border-primary/20 bg-primary/5 shadow-soft">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-11 w-11 rounded-xl gradient-primary flex items-center justify-center text-white">
              <Upload className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[13px] font-semibold truncate">Uploading: {uploadName}</p>
                <span className="text-[12px] font-bold text-primary tabular-nums">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => { setUploadName(null); setUploadProgress(0); }}
            >
              <X className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search videos…"
            className="pl-9 h-10 rounded-lg"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center bg-muted rounded-lg p-0.5">
          <Button
            size="sm"
            variant={view === "grid" ? "default" : "ghost"}
            onClick={() => setView("grid")}
            className={`h-9 rounded-md ${view === "grid" ? "gradient-primary text-white" : ""}`}
          >
            <Grid3x3 className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant={view === "list" ? "default" : "ghost"}
            onClick={() => setView("list")}
            className={`h-9 rounded-md ${view === "list" ? "gradient-primary text-white" : ""}`}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <Film className="h-12 w-12 text-muted-foreground/40 mx-auto" />
          <p className="text-muted-foreground mt-4">
            {items.length === 0 ? "No videos uploaded yet" : "No videos match your search"}
          </p>
          {items.length === 0 && (
            <Button
              className="mt-4 gradient-primary text-white"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4 mr-2" />Upload Your First Video
            </Button>
          )}
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((v, i) => (
            <Card key={v.id} className="rounded-2xl overflow-hidden shadow-soft hover:shadow-elegant transition-all hover:-translate-y-1 group">
              <div
                className={`aspect-video bg-gradient-to-br ${tones[i % tones.length]} relative flex items-center justify-center cursor-pointer`}
                onClick={() => setPreview(v)}
              >
                <Film className="h-12 w-12 text-white/40" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="h-14 w-14 rounded-full bg-white/95 flex items-center justify-center shadow-2xl">
                    <Play className="h-6 w-6 text-primary ml-0.5" fill="currentColor" />
                  </div>
                </div>
              </div>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {renameId === v.id ? (
                      <div className="flex items-center gap-1">
                        <Input
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="h-7 text-[13px] py-0"
                          autoFocus
                          onKeyDown={(e) => e.key === "Enter" && saveRename()}
                        />
                        <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={saveRename}>
                          <Check className="h-3.5 w-3.5 text-success" />
                        </Button>
                      </div>
                    ) : (
                      <p className="text-[13.5px] font-semibold truncate">{v.name}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {v.sizeFormatted} · {new Date(v.uploadedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setPreview(v)}>
                        <Play className="h-4 w-4 mr-2" />Preview
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handlePlayOnTV(v)}>
                        <FileVideo className="h-4 w-4 mr-2" />Play on TV
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleRename(v)}>
                        <Pencil className="h-4 w-4 mr-2" />Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <a href={`${BACKEND_URL}${v.url}`} download={v.originalName}>
                          <Download className="h-4 w-4 mr-2" />Download
                        </a>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(v)}>
                        <Trash2 className="h-4 w-4 mr-2" />Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="rounded-2xl shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="text-left p-3.5 pl-5">Video</th>
                  <th className="text-left p-3.5"><HardDrive className="h-3.5 w-3.5 inline mr-1" />Size</th>
                  <th className="text-left p-3.5"><Calendar className="h-3.5 w-3.5 inline mr-1" />Uploaded</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((v, i) => (
                  <tr key={v.id} className="border-t border-border hover:bg-muted/40">
                    <td className="p-3 pl-5">
                      <div className="flex items-center gap-3">
                        <div className={`h-11 w-16 rounded-lg bg-gradient-to-br ${tones[i % tones.length]} flex items-center justify-center shrink-0`}>
                          <Film className="h-4 w-4 text-white/70" />
                        </div>
                        <span className="font-medium text-[13px]">{v.name}</span>
                      </div>
                    </td>
                    <td className="p-3 tabular-nums text-[12.5px]">{v.sizeFormatted}</td>
                    <td className="p-3 text-[12.5px] text-muted-foreground">
                      {new Date(v.uploadedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td className="p-3 pr-5 text-right">
                      <Button size="sm" variant="ghost" onClick={() => setPreview(v)}>
                        <Play className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-primary" onClick={() => handlePlayOnTV(v)}>
                        <FileVideo className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(v)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Preview Dialog */}
      <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
        <DialogContent className="max-w-3xl rounded-2xl">
          <DialogHeader>
            <DialogTitle>{preview?.name}</DialogTitle>
          </DialogHeader>
          {preview && (
            <div className="space-y-4">
             <video
  src={
    preview.url.startsWith("http")
      ? preview.url
      : `${BACKEND_URL}${preview.url}`
  }
  controls
  autoPlay
  className="w-full rounded-xl bg-black"
  style={{ maxHeight: "400px" }}
/>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">File Size</p>
                  <p className="font-semibold mt-0.5">{preview.sizeFormatted}</p>
                </div>
                <div>
                  <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">Uploaded</p>
                  <p className="font-semibold mt-0.5">
                    {new Date(preview.uploadedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setPreview(null)}>Close</Button>
                <Button
                  className="gradient-primary text-white border-0"
                  onClick={() => { handlePlayOnTV(preview); setPreview(null); }}
                >
                  <Play className="h-4 w-4 mr-2" />Play on TV
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
