import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Siren, Flame, DoorOpen, Activity, AlertOctagon, Lock, ShieldAlert, X,
  Bell, Clock, MapPin,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";
import { socket } from "@/lib/socket";

export const Route = createFileRoute("/emergency")({
  head: () => ({ meta: [{ title: "Emergency Broadcast — 4S Hospital CMS" }] }),
  component: Emergency,
});

const codes = [
  { code: "Medical Emergency", desc: "Patient requires immediate medical attention", icon: Activity, color: "from-red-600 to-red-500" },
  { code: "Fire Alert", desc: "Fire detected — evacuation may be required", icon: Flame, color: "from-orange-600 to-red-500" },
  { code: "Evacuation", desc: "Full or partial facility evacuation order", icon: DoorOpen, color: "from-amber-500 to-orange-600" },
  { code: "Code Blue", desc: "Cardiac or respiratory arrest — crash cart needed", icon: Activity, color: "from-blue-600 to-blue-500" },
  { code: "Code Red", desc: "Fire emergency — code red response team", icon: AlertOctagon, color: "from-red-700 to-red-600" },
  { code: "Lockdown", desc: "Facility-wide security lockdown", icon: Lock, color: "from-slate-700 to-slate-600" },
];

interface EmergencyState {
  active: boolean;
  code: string | null;
  startTime: string | null;
  triggeredBy: string | null;
}

function Emergency() {
  const [emergency, setEmergency] = useState<EmergencyState>({
    active: false,
    code: null,
    startTime: null,
    triggeredBy: null,
  });

  useEffect(() => {
    // Listen for emergency state from server
    const onUpdate = (data: EmergencyState) => setEmergency(data);
    const onSync = (data: any) => {
      if (data.emergency) setEmergency(data.emergency);
    };

    socket.on("emergency:start", onUpdate);
    socket.on("emergency:cancel", () => setEmergency({ active: false, code: null, startTime: null, triggeredBy: null }));
    socket.on("stateSync", onSync);

    return () => {
      socket.off("emergency:start", onUpdate);
      socket.off("emergency:cancel");
      socket.off("stateSync", onSync);
    };
  }, []);

  const handleTrigger = (code: string) => {
    const emData = {
      code,
      triggeredBy: "Admin",
      active: true,
    };
    socket.emit("emergency:start", emData);

    // Optimistic update
    setEmergency({
      active: true,
      code,
      startTime: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }),
      triggeredBy: "Admin",
    });

    toast.error(`EMERGENCY: ${code} broadcast to all displays`);
  };

  const handleCancel = () => {
    socket.emit("emergency:cancel");
    setEmergency({ active: false, code: null, startTime: null, triggeredBy: null });
    toast.success("Emergency broadcast cancelled");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Critical Broadcast"
        title="Emergency Control Center"
        description="Trigger emergency broadcasts instantly. These alerts override all running content."
        actions={
          emergency.active && (
            <Button
              variant="outline"
              className="h-9 rounded-lg border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
              onClick={handleCancel}
            >
              <X className="h-4 w-4 mr-2" />Cancel Emergency
            </Button>
          )
        }
      />

      {emergency.active && (
        <Card className="rounded-2xl overflow-hidden shadow-elegant border-destructive/40 animate-pulse">
          <div className="bg-gradient-to-br from-destructive to-red-700 text-white p-8 relative overflow-hidden">
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "repeating-linear-gradient(45deg, white, white 10px, transparent 10px, transparent 20px)" }} />
            <div className="relative flex items-center gap-5">
              <div className="h-20 w-20 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center shadow-2xl animate-pulse">
                <Siren className="h-10 w-10" />
              </div>
              <div className="flex-1">
                <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/20 mb-2">
                  ACTIVE · ALL DISPLAYS
                </Badge>
                <h2 className="text-4xl font-black tracking-tight">{emergency.code}</h2>
                <p className="text-white/85 mt-1.5">Broadcasting on display · Triggered by {emergency.triggeredBy}</p>
                <div className="flex items-center gap-4 mt-3 text-[12px]">
                  {emergency.startTime && (
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />Started {emergency.startTime}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Bell className="h-3.5 w-3.5" />Alert active
                  </span>
                </div>
              </div>
              <Button
                className="bg-white text-destructive hover:bg-white/90 rounded-lg h-10 font-semibold"
                onClick={handleCancel}
              >
                End Broadcast
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {codes.map((c) => (
          <Card
            key={c.code}
            className="rounded-2xl overflow-hidden shadow-soft hover:shadow-elegant transition-all hover:-translate-y-1 group cursor-pointer"
            onClick={() => handleTrigger(c.code)}
          >
            <div className={`bg-gradient-to-br ${c.color} p-6 text-white relative overflow-hidden`}>
              <ShieldAlert className="absolute -right-6 -bottom-6 h-32 w-32 text-white/10" />
              <c.icon className="h-9 w-9" />
              <h3 className="text-xl font-bold mt-4">{c.code}</h3>
              <p className="text-white/85 text-[12.5px] mt-1 leading-relaxed">{c.desc}</p>
              <Button
                className="mt-5 bg-white text-foreground hover:bg-white/95 rounded-lg w-full h-10 font-bold"
                onClick={(e) => { e.stopPropagation(); handleTrigger(c.code); }}
              >
                <Siren className="h-4 w-4 mr-2" />Trigger Now
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
