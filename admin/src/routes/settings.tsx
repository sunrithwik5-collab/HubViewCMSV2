import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Save, Globe, Palette, Clock, Database, Phone, MapPin, Building2, Siren, Sun, Moon, Monitor, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";
import { settings as settingsApi, type Settings } from "@/lib/api";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — 4S Hospital CMS" }] }),
  component: Settings,
});

function Settings() {
  const [form, setForm] = useState<Settings>({
    hospitalName: "4S Multi-Specialty Hospital",
    address: "12 Trichy Road, RS Puram, Coimbatore – 641 002, Tamil Nadu",
    phone: "+91 422 4567 800",
    emergency: "+91 422 4567 911",
    language: "en",
    timezone: "ist",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">("light");

  useEffect(() => {
    settingsApi.get()
      .then((s) => setForm(s))
      .catch(() => toast.error("Failed to load settings"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await settingsApi.update(form);
      setForm(updated);
      toast.success("Settings saved to server");
    } catch (err: any) {
      toast.error(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = (t: typeof theme) => {
    setTheme(t);
    if (t === "dark") document.documentElement.classList.add("dark");
    else if (t === "light") document.documentElement.classList.remove("dark");
    else document.documentElement.classList.toggle("dark", window.matchMedia("(prefers-color-scheme: dark)").matches);
  };

  if (loading) {
    return <div className="flex items-center justify-center py-24"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Hospital information, system preferences and display configuration."
        actions={
          <Button
            className="h-9 rounded-lg gradient-primary text-white border-0 shadow-elegant"
            onClick={handleSave}
            disabled={saving}
          >
            <Save className="h-4 w-4 mr-2" />{saving ? "Saving…" : "Save Changes"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hospital Info */}
        <Card className="rounded-2xl shadow-soft">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />Hospital Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Hospital Name</Label>
              <Input
                value={form.hospitalName}
                onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
                className="mt-1.5 h-10 rounded-lg"
              />
            </div>
            <div>
              <Label className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />Address</Label>
              <Textarea
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1.5 rounded-lg"
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1.5 h-10 rounded-lg"
                />
              </div>
              <div>
                <Label className="flex items-center gap-1.5"><Siren className="h-3.5 w-3.5 text-destructive" />Emergency</Label>
                <Input
                  value={form.emergency}
                  onChange={(e) => setForm({ ...form, emergency: e.target.value })}
                  className="mt-1.5 h-10 rounded-lg"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Appearance & Locale */}
        <Card className="rounded-2xl shadow-soft">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />Appearance & Locale
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="flex items-center gap-1.5"><Globe className="h-3.5 w-3.5" />Language</Label>
                <Select value={form.language} onValueChange={(v) => setForm({ ...form, language: v })}>
                  <SelectTrigger className="mt-1.5 h-10 rounded-lg"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="ta">தமிழ் (Tamil)</SelectItem>
                    <SelectItem value="hi">हिन्दी (Hindi)</SelectItem>
                    <SelectItem value="ml">മലയാളം (Malayalam)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />Timezone</Label>
                <Select value={form.timezone} onValueChange={(v) => setForm({ ...form, timezone: v })}>
                  <SelectTrigger className="mt-1.5 h-10 rounded-lg"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ist">Asia/Kolkata (IST)</SelectItem>
                    <SelectItem value="gst">Asia/Dubai (GST)</SelectItem>
                    <SelectItem value="utc">UTC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Theme</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {[
                  { n: "Light", v: "light" as const, icon: Sun, c: "bg-white border-2" },
                  { n: "Dark", v: "dark" as const, icon: Moon, c: "bg-slate-900" },
                  { n: "System", v: "system" as const, icon: Monitor, c: "bg-gradient-to-r from-white to-slate-900" },
                ].map((t) => (
                  <button
                    key={t.n}
                    className={`rounded-xl border p-3 hover:border-primary transition-colors text-left ${theme === t.v ? "border-primary ring-1 ring-primary" : "border-border"}`}
                    onClick={() => handleThemeChange(t.v)}
                  >
                    <div className={`h-10 rounded-lg ${t.c}`} />
                    <div className="flex items-center gap-2 mt-2">
                      <t.icon className="h-3.5 w-3.5" />
                      <p className="text-[12px] font-semibold">{t.n}</p>
                      {theme === t.v && <Check className="h-3 w-3 text-primary ml-auto" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Backup */}
        <Card className="rounded-2xl shadow-soft lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" />Server & Storage
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Backend Server</p>
              <p className="text-base font-bold mt-1">localhost:3000</p>
              <p className="text-[11px] text-success font-medium mt-1">Connected · Running</p>
            </div>
            <div className="rounded-xl border border-border p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Upload Directory</p>
              <p className="text-sm font-mono font-bold mt-1">server/uploads/</p>
              <p className="text-[11px] text-muted-foreground mt-1">All uploaded videos stored here</p>
            </div>
            <div className="rounded-xl border border-border p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">State Persistence</p>
              <p className="text-sm font-mono font-bold mt-1">server/data/state.json</p>
              <p className="text-[11px] text-success font-medium mt-1">Auto-saved on every change</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
