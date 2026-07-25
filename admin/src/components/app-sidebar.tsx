import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Film, ListMusic, Tv, Megaphone, Siren,
  Settings, LifeBuoy, Activity,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarFooter, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const main = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Media Library", url: "/media", icon: Film },
  { title: "Playlist Builder", url: "/playlists", icon: ListMusic },
  { title: "TV Management", url: "/tvs", icon: Tv },
  { title: "Announcements", url: "/announcements", icon: Megaphone },
  { title: "Emergency", url: "/emergency", icon: Siren },
];
const sys = [
  { title: "Settings", url: "/settings", icon: Settings },
  { title: "Help & Support", url: "/help", icon: LifeBuoy },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (p: string) => (p === "/" ? pathname === "/" : pathname.startsWith(p));

  const renderGroup = (label: string, items: typeof main) => (
    <SidebarGroup>
      {!collapsed && <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70 font-semibold">{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const active = isActive(item.url);
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild isActive={active} tooltip={item.title} className="h-10 rounded-xl data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:font-semibold hover:bg-sidebar-accent transition-all">
                  <Link to={item.url} className="flex items-center gap-3">
                    <item.icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-primary" : ""}`} />
                    {!collapsed && <span className="text-[13.5px]">{item.title}</span>}
                    {active && !collapsed && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="h-16 border-b border-sidebar-border px-3">
        <Link to="/" className="flex items-center gap-2.5 h-full">
          <div className="relative h-9 w-9 rounded-xl gradient-primary flex items-center justify-center shadow-glow shrink-0">
            <Activity className="h-5 w-5 text-white" strokeWidth={2.5} />
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-secondary border-2 border-sidebar" />
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-tight">
              <span className="text-[15px] font-bold tracking-tight">4S Hospital</span>
              <span className="text-[10px] text-muted-foreground font-medium">Signage CMS</span>
            </div>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent className="px-2 py-3">
        {renderGroup("Main", main)}
        {renderGroup("System", sys)}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-3">
        {!collapsed ? (
          <div className="rounded-xl bg-muted p-3">
            <p className="text-[11px] font-semibold text-muted-foreground">HUBVIEW CMS</p>
            <p className="text-[13px] font-bold mt-0.5">4S Hospital</p>
            <p className="text-[10px] text-muted-foreground mt-1">Digital Signage System</p>
          </div>
        ) : (
          <div className="h-8 w-8 rounded-lg gradient-primary mx-auto" />
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
