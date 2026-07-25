import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LifeBuoy, BookOpen, Video, MessageSquare, Mail, Phone, Search, ChevronRight, ExternalLink, Play, FileText, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader } from "@/components/page-header";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/help")({
  head: () => ({ meta: [{ title: "Help & Support — 4S Hospital CMS" }] }),
  component: Help,
});

const cards = [
  { i: BookOpen, t: "Documentation", d: "Step-by-step guides for every module", c: "primary" },
  { i: Video, t: "Video Tutorials", d: "Watch 50+ short walkthroughs", c: "secondary" },
  { i: MessageSquare, t: "Live Chat", d: "Average response under 3 minutes", c: "success" },
  { i: LifeBuoy, t: "Submit Ticket", d: "Detailed technical assistance", c: "primary" },
];

const faqs = [
  { q: "How do I add a new TV to the system?", a: "Navigate to TV Management and click 'Add Display'. Enter the device's IP address and assign it to a location. The TV will appear once it pairs with the CMS agent." },
  { q: "Can I schedule different playlists for morning and evening?", a: "Yes. Use the Scheduler module to assign one of four daypart playlists (Morning, Afternoon, Evening, Night) to any combination of weekdays." },
  { q: "What happens when an emergency broadcast is triggered?", a: "All connected displays immediately override current content and show the emergency template at full volume until the administrator cancels it." },
  { q: "How large can a single video upload be?", a: "Individual files up to 2 GB are supported. We recommend H.264 MP4 at 1080p or 4K, 30 fps, with a bitrate under 25 Mbps." },
  { q: "Where are backups stored?", a: "Daily backups are stored on-premises and replicated to your secure cloud archive. The last 30 daily and 12 monthly snapshots are retained." },
  { q: "How do I manage doctor availability?", a: "Go to the Doctors page. You can toggle availability for today and tomorrow, edit schedules, and update consultation fees." },
  { q: "Can I control TV volume remotely?", a: "Yes. In TV Management, each display has a volume slider and mute toggle that works in real-time." },
  { q: "How does the queue system work?", a: "The Queue Display shows live token numbers. Click 'Next Token' to advance, or set a specific number. Fullscreen mode is available for waiting areas." },
];

const tutorials = [
  { title: "Getting Started with 4S CMS", duration: "5:32", category: "Basics" },
  { title: "Uploading & Managing Media", duration: "8:15", category: "Media" },
  { title: "Building Your First Playlist", duration: "6:45", category: "Playlists" },
  { title: "Scheduling Content", duration: "4:20", category: "Scheduler" },
  { title: "Emergency Broadcast Procedures", duration: "3:50", category: "Emergency" },
  { title: "Doctor Management", duration: "7:10", category: "Operations" },
];

function Help() {
  const [search, setSearch] = useState("");
  const [showVideo, setShowVideo] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<{ from: "user" | "agent"; text: string }[]>([
    { from: "agent", text: "Hello! I'm your 4S CMS support assistant. How can I help you today?" },
  ]);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketBody, setTicketBody] = useState("");

  const filteredFaqs = faqs.filter(
    (f) =>
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTutorials = tutorials.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleSendMessage = () => {
    if (!chatMessage.trim()) return;
    setChatHistory([...chatHistory, { from: "user", text: chatMessage }]);
    setChatMessage("");
    setTimeout(() => {
      const responses = [
        "I understand. Let me help you with that.",
        "That's a great question. Here's what you need to know...",
        "I can guide you through that process step by step.",
        "For that issue, I recommend checking the documentation first.",
      ];
      setChatHistory((prev) => [
        ...prev,
        { from: "agent", text: responses[Math.floor(Math.random() * responses.length)] },
      ]);
    }, 1200);
  };

  const handleSubmitTicket = () => {
    if (!ticketSubject.trim() || !ticketBody.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    setShowTicket(false);
    setTicketSubject("");
    setTicketBody("");
    toast.success("Support ticket submitted. We'll respond within 2 hours.");
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Support" title="Help & Support Center" description="Documentation, video tutorials, and direct access to our 24×7 support team." />

      <Card className="rounded-2xl shadow-elegant overflow-hidden border-0">
        <div className="gradient-hero p-8 lg:p-10 text-white">
          <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/20 mb-3">24×7 PRIORITY SUPPORT</Badge>
          <h2 className="text-2xl lg:text-3xl font-bold">How can we help you today?</h2>
          <div className="relative mt-5 max-w-2xl">
            <Search className="h-5 w-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search docs, tutorials, FAQs…"
              className="pl-12 h-12 text-base bg-white text-foreground rounded-xl border-0 shadow-2xl"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <Button size="icon" variant="ghost" className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8" onClick={() => setSearch("")}>
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          {search && (
            <p className="text-white/70 text-sm mt-3">
              {filteredFaqs.length + filteredTutorials.length} results found
            </p>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Card key={c.t} className="rounded-2xl shadow-soft hover:shadow-elegant transition-all hover:-translate-y-1 cursor-pointer" onClick={() => {
            if (c.t === "Video Tutorials") setShowVideo(true);
            else if (c.t === "Live Chat") setShowChat(true);
            else if (c.t === "Submit Ticket") setShowTicket(true);
            else toast.info(`${c.t} opened`);
          }}>
            <CardContent className="p-5">
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center bg-${c.c}/10`}><c.i className={`h-5 w-5 text-${c.c}`} /></div>
              <p className="text-base font-bold mt-4">{c.t}</p>
              <p className="text-[12.5px] text-muted-foreground mt-1">{c.d}</p>
              <div className="text-primary text-[12px] font-semibold mt-3 flex items-center gap-1">Open<ChevronRight className="h-3.5 w-3.5" /></div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search Results */}
      {search && (
        <div className="space-y-4">
          {filteredTutorials.length > 0 && (
            <Card className="rounded-2xl shadow-soft">
              <CardHeader><CardTitle className="text-base">Video Tutorials</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {filteredTutorials.map((t) => (
                    <div key={t.title} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/40 transition-colors cursor-pointer" onClick={() => setShowVideo(true)}>
                      <div className="h-10 w-16 rounded-lg bg-gradient-to-br from-primary/30 to-secondary/30 flex items-center justify-center shrink-0">
                        <Play className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[13px] font-semibold">{t.title}</p>
                        <p className="text-[11px] text-muted-foreground">{t.category} · {t.duration}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <Card className="rounded-2xl shadow-soft">
          <CardHeader><CardTitle className="text-base">Frequently Asked Questions</CardTitle></CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="space-y-2">
              {filteredFaqs.map((f, i) => (
                <AccordionItem key={i} value={`f${i}`} className="border border-border rounded-xl px-4 data-[state=open]:bg-muted/40">
                  <AccordionTrigger className="text-[13.5px] font-semibold hover:no-underline">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-[13px] text-muted-foreground leading-relaxed">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            {filteredFaqs.length === 0 && search && (
              <div className="text-center py-8 text-muted-foreground">
                <Search className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p>No FAQs match your search</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="rounded-2xl shadow-soft">
            <CardHeader><CardTitle className="text-base">Contact Support</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[
                { i: Phone, l: "Priority Hotline", v: "+91 80 4099 5000", s: "24×7 Enterprise" },
                { i: Mail, l: "Email Support", v: "enterprise@4scms.in", s: "Reply within 2 hrs" },
                { i: MessageSquare, l: "Live Chat", v: "Available now", s: "Avg. 2 min response", b: true },
              ].map((c) => (
                <div key={c.l} className="flex items-center gap-3 p-3 rounded-xl bg-muted/40 hover:bg-muted transition-colors cursor-pointer" onClick={() => c.l === "Live Chat" ? setShowChat(true) : toast.info(`${c.l}: ${c.v}`)}>
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center"><c.i className="h-4 w-4 text-primary" /></div>
                  <div className="flex-1 min-w-0"><p className="text-[12px] font-semibold">{c.l}</p><p className="text-[12.5px] text-muted-foreground truncate">{c.v}</p><p className="text-[10.5px] text-success font-medium">{c.s}</p></div>
                  {c.b && <span className="h-2 w-2 rounded-full bg-success animate-pulse" />}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-soft overflow-hidden border-0">
            <div className="gradient-primary p-5 text-white">
              <p className="text-[11px] uppercase tracking-wider opacity-85 font-semibold">System Version</p>
              <p className="text-2xl font-bold mt-1">4S CMS v4.2.1</p>
              <p className="text-[12px] opacity-85 mt-1">Last updated: Jun 24, 2026</p>
              <Button className="mt-4 w-full bg-white text-primary hover:bg-white/95 rounded-lg" onClick={() => toast.info("Release notes opened")}>Release Notes<ExternalLink className="h-3.5 w-3.5 ml-1.5" /></Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Video Dialog */}
      <Dialog open={showVideo} onOpenChange={setShowVideo}>
        <DialogContent className="max-w-3xl rounded-2xl">
          <DialogHeader><DialogTitle>Video Tutorials</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {tutorials.map((t) => (
              <div key={t.title} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/40 transition-colors cursor-pointer" onClick={() => toast.success(`Playing: ${t.title}`)}>
                <div className="h-12 w-20 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0">
                  <Play className="h-5 w-5 text-white" fill="currentColor" />
                </div>
                <div className="flex-1">
                  <p className="text-[13px] font-semibold">{t.title}</p>
                  <p className="text-[11px] text-muted-foreground">{t.category} · {t.duration}</p>
                </div>
                <Button size="sm" variant="outline" className="rounded-lg">Watch</Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Chat Dialog */}
      <Dialog open={showChat} onOpenChange={setShowChat}>
        <DialogContent className="max-w-md rounded-2xl h-[500px] flex flex-col">
          <DialogHeader><DialogTitle>Live Support Chat</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto space-y-3 p-2">
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex ${msg.from === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-xl p-3 text-[13px] ${msg.from === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  {msg.text}
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-2 border-t">
            <Input placeholder="Type your message…" className="h-10 rounded-lg" value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSendMessage()} />
            <Button className="h-10 rounded-lg gradient-primary text-white border-0" onClick={handleSendMessage}>Send</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Ticket Dialog */}
      <Dialog open={showTicket} onOpenChange={setShowTicket}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader><DialogTitle>Submit Support Ticket</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Subject</label>
              <Input value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Brief description of issue" className="mt-1.5 h-10 rounded-lg" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Description</label>
              <textarea value={ticketBody} onChange={(e) => setTicketBody(e.target.value)} placeholder="Detailed explanation…" className="mt-1.5 w-full rounded-lg border border-input bg-transparent p-3 text-sm min-h-[120px]" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowTicket(false)}>Cancel</Button>
              <Button className="gradient-primary text-white border-0" onClick={handleSubmitTicket}>Submit Ticket</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
