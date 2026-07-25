import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Megaphone, Send, Eye, History,
  Heart, Stethoscope, Syringe, Droplet, Sparkles, Siren, FileText, Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";
import { socket } from "@/lib/socket";
import { announcement } from "@/lib/api";

export const Route = createFileRoute("/announcements")({
  head: () => ({ meta: [{ title: "Announcements — 4S Hospital CMS" }] }),
  component: Announcements,
});

interface AnnouncementEntry {
  id: string;
  title: string;
  content: string;
  type: string;
  time: string;
  status: "Published" | "Cleared";
}

const templates = [
  { name: "General", icon: FileText, tone: "primary", defaultTitle: "General Announcement", defaultContent: "This is a general announcement for all visitors and staff." },
  { name: "Health Camp", icon: Heart, tone: "secondary", defaultTitle: "Free Health Camp", defaultContent: "Join us for a FREE health check-up camp.\n\n• Comprehensive health screening\n• Expert consultations\n• Free wellness kits\n\nAll are welcome!" },
  { name: "Blood Donation", icon: Droplet, tone: "destructive", defaultTitle: "Blood Donation Camp", defaultContent: "Donate blood, save lives!\n\n• Voluntary blood donation\n• Free health check\n• Refreshments provided\n\nYour contribution matters." },
  { name: "Vaccination", icon: Syringe, tone: "success", defaultTitle: "Vaccination Drive", defaultContent: "Protect yourself and your family.\n\n• Free vaccination\n• Walk-in registration\n• Expert medical staff\n\nStay protected, stay healthy." },
  { name: "Doctor Available", icon: Stethoscope, tone: "primary", defaultTitle: "Doctor Now Available", defaultContent: "Our specialist is now available for consultations.\n\nPlease visit the OPD for appointments." },
  { name: "Festival Wishes", icon: Sparkles, tone: "secondary", defaultTitle: "Festival Greetings", defaultContent: "Wishing you and your family a joyous celebration!\n\nFrom all of us at 4S Hospital." },
  { name: "Emergency", icon: Siren, tone: "destructive", defaultTitle: "URGENT NOTICE", defaultContent: "This is an urgent announcement. Please follow instructions from hospital staff.\n\nThank you for your cooperation." },
];

function Announcements() {
  const [activeTemplate, setActiveTemplate] = useState("Health Camp");
  const [title, setTitle] = useState("Free Cardiac Health Camp — This Saturday");
  const [content, setContent] = useState(`Join us for a FREE Cardiac Health Check-up Camp this Saturday at 4S Hospital.\n\n• ECG, BP & BMI screening\n• One-on-one consultation with Dr. Anitha Sharma, MD (Cardiology)\n• Free wellness kit for all attendees\n\n📅 Saturday, 28 June 2026\n🕘 9:00 AM – 1:00 PM\n📍 4S Hospital, Ground Floor Conference Hall`);
  const [history, setHistory] = useState<AnnouncementEntry[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [activeOnDisplay, setActiveOnDisplay] = useState(false);

  useEffect(() => {
    announcement
  .get()
  .then((data) => setActiveOnDisplay(!!data.active))
  .catch(() => {});

    const onPublish = () => setActiveOnDisplay(true);
    const onClear = () => setActiveOnDisplay(false);
    socket.on("announcement:publish", onPublish);
    socket.on("announcement:clear", onClear);
    return () => {
      socket.off("announcement:publish", onPublish);
      socket.off("announcement:clear", onClear);
    };
  }, []);

  const handleTemplateChange = (name: string) => {
    setActiveTemplate(name);
    const t = templates.find((tm) => tm.name === name);
    if (t) {
      setTitle(t.defaultTitle);
      setContent(t.defaultContent);
    }
  };

  const handlePublish = async () => {
    if (!title.trim() || !content.trim()) {
      toast.error("Title and content are required");
      return;
    }

    setPublishing(true);
    try {
      const annData = {
        active: true,
        title: title.trim(),
        content: content.trim(),
        type: activeTemplate,
      };

      // Emit to backend — it will broadcast to the display
      socket.emit("announcement:publish", annData);

      const entry: AnnouncementEntry = {
        id: `a${Date.now()}`,
        title: title.trim(),
        content: content.trim(),
        type: activeTemplate,
        time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }),
        status: "Published",
      };

      setHistory((prev) => [entry, ...prev]);
      toast.success("Announcement published to display!");
    } catch (err: any) {
      toast.error(`Failed: ${err.message}`);
    } finally {
      setPublishing(false);
    }
  };

  const handleClear = () => {
    socket.emit("announcement:clear");
    setHistory((prev) =>
      prev.map((h) => h.status === "Published" ? { ...h, status: "Cleared" as const } : h)
    );
    toast.success("Announcement cleared from display");
  };

  const handleDelete = (id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
    toast.success("Removed from history");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Broadcast"
        title="Announcements"
        description="Compose and publish announcements to the hospital display in real time."
        actions={
          <>
            <Button variant="outline" className="h-9 rounded-lg" onClick={() => setShowPreview(true)}>
              <Eye className="h-4 w-4 mr-2" />Preview
            </Button>
            {activeOnDisplay && (
              <Button variant="outline" className="h-9 rounded-lg border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground" onClick={handleClear}>
                Clear Display
              </Button>
            )}
            <Button
              className="h-9 rounded-lg gradient-primary text-white border-0 shadow-elegant"
              onClick={handlePublish}
              disabled={publishing}
            >
              <Send className="h-4 w-4 mr-2" />{publishing ? "Publishing…" : "Publish Now"}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        {/* Templates */}
        <Card className="rounded-2xl shadow-soft h-fit">
          <CardHeader className="pb-3"><CardTitle className="text-sm">Templates</CardTitle></CardHeader>
          <CardContent className="p-3 pt-0 space-y-1">
            {templates.map((t) => (
              <button
                key={t.name}
                onClick={() => handleTemplateChange(t.name)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left ${activeTemplate === t.name ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}
              >
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center bg-${t.tone}/10`}>
                  <t.icon className={`h-4 w-4 text-${t.tone}`} />
                </div>
                <span className="text-[13px] font-medium">{t.name}</span>
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="rounded-2xl shadow-soft">
            <CardContent className="p-5 space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 h-11 text-base font-semibold rounded-lg"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Content</label>
                <Textarea
                  rows={8}
                  className="mt-1.5 rounded-lg text-[14px] leading-relaxed"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Live preview */}
          <Card className="rounded-2xl overflow-hidden shadow-elegant">
            <div className="gradient-hero p-8 text-white relative">
              <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/20">
                <Megaphone className="h-3 w-3 mr-1.5" />PREVIEW
              </Badge>
              <h2 className="text-3xl font-bold mt-3">{title || "Announcement title"}</h2>
              <p className="text-white/80 mt-2 text-sm whitespace-pre-line line-clamp-3">{content || "Announcement content will appear here"}</p>
            </div>
          </Card>

          {/* History */}
          <Card className="rounded-2xl shadow-soft">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base flex items-center gap-2">
                <History className="h-4 w-4" />Broadcast History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {history.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">No announcements sent yet</div>
              ) : (
                history.map((h) => (
                  <div key={h.id} className="flex items-center gap-4 px-5 py-3 border-t border-border hover:bg-muted/40 transition-colors group">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Megaphone className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] font-semibold truncate">{h.title}</p>
                      <p className="text-[11px] text-muted-foreground">{h.type} · {h.time}</p>
                    </div>
                    <Badge variant={h.status === "Published" ? "secondary" : "outline"}>
                      {h.status}
                    </Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(h.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-2xl rounded-2xl">
          <DialogHeader><DialogTitle>TV Display Preview</DialogTitle></DialogHeader>
          <div className="gradient-hero p-8 text-white rounded-xl">
            <Badge className="bg-white/20 text-white border-white/30">
              <Megaphone className="h-3 w-3 mr-1.5" />ANNOUNCEMENT
            </Badge>
            <h2 className="text-2xl font-bold mt-3">{title}</h2>
            <p className="text-white/85 mt-2 whitespace-pre-line">{content}</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
