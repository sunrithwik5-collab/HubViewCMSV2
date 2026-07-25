import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, Cloud, Tv, Server, Search, Sun, Moon } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getStoredUser, logout } from "@/lib/auth";

function useNow() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  return now;
}

export function TopBar() {
  const now = useNow();
  const navigate = useNavigate();
  const [dark, setDark] = useState(false);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);

  const user = getStoredUser();
  const displayName = user?.name || "Admin";
  const displayRole = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "Administrator";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "A";

  function handleSignOut() {
    logout();
    navigate({ to: "/login" });
  }

  const time = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
  const date = now.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });

  return (
    <header className="sticky top-0 z-30 h-16 flex items-center gap-3 px-4 lg:px-6 border-b border-border glass-strong">
      <SidebarTrigger className="h-9 w-9 rounded-lg hover:bg-accent" />
      <div className="hidden md:flex items-center gap-2 ml-1">
        <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center text-white text-[11px] font-bold">4S</div>
        <div className="leading-tight">
          <p className="text-[13px] font-bold tracking-tight">4S Hospital</p>
          <p className="text-[10px] text-muted-foreground">Digital Signage CMS</p>
        </div>
      </div>

      <div className="hidden lg:flex items-center relative ml-4 w-72">
        <Search className="h-4 w-4 absolute left-3 text-muted-foreground" />
        <Input placeholder="Search videos, playlists, TVs…" className="pl-9 h-9 bg-muted/60 border-transparent rounded-lg text-[13px] focus-visible:bg-card" />
        <kbd className="absolute right-3 text-[10px] text-muted-foreground border border-border rounded px-1.5 py-0.5">⌘K</kbd>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <div className="hidden xl:flex items-center gap-2 px-3 h-9 rounded-lg bg-muted/60">
          <Cloud className="h-4 w-4 text-secondary" />
          <span className="text-[12px] font-semibold">28°C</span>
          <span className="text-[11px] text-muted-foreground">Coimbatore · Partly Cloudy</span>
        </div>

        <div className="hidden md:flex flex-col items-end leading-tight px-3 border-l border-border">
          <span className="text-[13px] font-bold tabular-nums">{time}</span>
          <span className="text-[10px] text-muted-foreground">{date}</span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-success/10 border border-success/20">
          <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
          <Server className="h-3.5 w-3.5 text-success" />
          <span className="text-[11px] font-semibold text-success">Online</span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-primary/10 border border-primary/20">
          <Tv className="h-3.5 w-3.5 text-primary" />
          <span className="text-[11px] font-semibold text-primary">12 / 14 TVs</span>
        </div>

        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg" onClick={() => setDark(d => !d)}>
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg relative">
              <Bell className="h-4 w-4" />
              <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center bg-destructive text-[9px]">5</Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Notifications</span><Badge variant="secondary">5 new</Badge>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {[
              { t: "ICU TV went offline", s: "2 min ago", c: "destructive" },
              { t: "Playlist 'Morning Awareness' published", s: "12 min ago", c: "success" },
              { t: "Storage 78% full — review media", s: "1 hr ago", c: "warning" },
              { t: "New video uploaded by Marketing", s: "2 hr ago", c: "primary" },
              { t: "System update 4.2.1 available", s: "Yesterday", c: "muted" },
            ].map((n, i) => (
              <DropdownMenuItem key={i} className="flex items-start gap-2 py-2.5">
                <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 bg-${n.c}`} />
                <div className="flex-1"><p className="text-[12.5px] font-medium">{n.t}</p><p className="text-[11px] text-muted-foreground">{n.s}</p></div>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 h-9 pl-1 pr-2.5 rounded-lg hover:bg-accent transition-colors">
              <Avatar className="h-7 w-7 ring-2 ring-primary/20">
                <AvatarImage src="" />
                <AvatarFallback className="gradient-primary text-white text-[11px] font-bold">{initials}</AvatarFallback>
              </Avatar>
              <div className="hidden lg:flex flex-col leading-tight items-start">
                <span className="text-[12px] font-semibold">{displayName}</span>
                <span className="text-[10px] text-muted-foreground">{displayRole}</span>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Preferences</DropdownMenuItem>
            <DropdownMenuItem>Activity Log</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onClick={handleSignOut}>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
