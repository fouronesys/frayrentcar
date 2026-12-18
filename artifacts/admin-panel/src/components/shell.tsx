import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import { Plus, LayoutGrid, CarFront, CalendarCheck2, BellRing, Settings2, LogOut, Menu, X } from "lucide-react";
import { useGetAdminDashboard } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/fray";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const NAV = [
  { href: "/dashboard", label: "Resumen", icon: LayoutGrid },
  { href: "/fleet", label: "Flota", icon: CarFront },
  { href: "/bookings", label: "Reservas", icon: CalendarCheck2 },
  { href: "/push", label: "Notificaciones", icon: BellRing },
  { href: "/settings", label: "Ajustes", icon: Settings2 },
];

function Profile() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const name = user?.fullName || user?.primaryEmailAddress?.emailAddress || "Administrador";
  const initials = name.split(/[\s@]/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
  return (
    <div className="flex items-center gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-2.5">
      {user?.imageUrl ? (
        <img src={user.imageUrl} alt="" className="h-9 w-9 rounded-full ring-1 ring-gold/40 object-cover" />
      ) : (
        <div className="grid h-9 w-9 place-items-center rounded-full bg-gold/15 text-xs font-semibold text-gold ring-1 ring-gold/40">{initials}</div>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold" data-testid="text-admin-name">{name}</div>
        <div className="tick !text-[9px]">Propietario</div>
      </div>
      <button
        type="button"
        data-testid="button-logout"
        title="Cerrar sesión"
        onClick={() => signOut({ redirectUrl: basePath || "/" })}
        className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const [loc] = useLocation();
  const { data } = useGetAdminDashboard();
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link href="/dashboard" className="flex items-center gap-3 px-1 pt-1" onClick={onNavigate}>
        <img src={`${basePath}/logo.svg`} alt="Fray Rent Car" className="h-10 w-10" />
        <div>
          <div className="font-display text-base font-bold leading-none tracking-tight">FRAY <span className="gold-text">RENT CAR</span></div>
          <div className="tick mt-1 !text-[9px]">Cabina de control</div>
        </div>
      </Link>
      <div className="gold-line" />
      <div className="tick px-3 !text-[9px] !text-[#e3c27f]/70">Operación</div>
      <nav className="-mt-4 flex flex-col gap-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = loc === href || loc.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              data-testid={`link-nav-${href.slice(1)}`}
              className={cn(
                "group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-gradient-to-r from-[#d6b26a]/15 to-transparent text-foreground shadow-[inset_0_0_0_1px_rgba(214,178,106,0.18)]" : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-foreground",
              )}
            >
              <span className={cn("absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-gold shadow-[0_0_12px_2px_rgba(227,194,127,0.6)] transition-opacity", active ? "opacity-100" : "opacity-0")} />
              <Icon className={cn("h-4 w-4", active ? "text-gold" : "")} />
              <span className="flex-1">{label}</span>
              {href === "/bookings" && (data?.pendingBookings ?? 0) > 0 && (
                <span className="rounded-full bg-gold px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-foreground">{data?.pendingBookings}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto"><Profile /></div>
    </div>
  );
}

export function Shell({ title, kicker, actions, children }: { title: string; kicker?: string; actions?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="app-bg min-h-[100dvh]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-amber-400/10 bg-[linear-gradient(180deg,hsl(30_10%_6%/0.85),hsl(30_10%_3%/0.95))] backdrop-blur-xl lg:block">
        <SideNav />
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="rise absolute inset-y-0 left-0 w-72 border-r border-sidebar-border bg-sidebar">
            <button className="absolute right-3 top-4 text-muted-foreground" onClick={() => setOpen(false)} data-testid="button-close-menu"><X className="h-5 w-5" /></button>
            <SideNav onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-amber-400/10 bg-black/45 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-4 md:px-8">
            <button className="lg:hidden text-muted-foreground" onClick={() => setOpen(true)} data-testid="button-open-menu"><Menu className="h-5 w-5" /></button>
            <div className="min-w-0 flex-1">
              {kicker && <div className="tick">{kicker}</div>}
              <h1 className="font-display text-xl font-bold tracking-tight md:text-2xl">{title}</h1>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-amber-400/15 px-3 py-1 font-mono text-[11px] capitalize text-muted-foreground xl:inline">{fmtDate(new Date().toISOString(), "EEE d MMM yyyy")}</span>
              {actions ?? <Link href="/fleet" data-testid="button-quick-fleet" className="gold-btn flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-bold"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Gestionar flota</span></Link>}
            </div>
          </div>
        </header>
        <main className="px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

export function StatusPill({ status, meta }: { status: string; meta: Record<string, { label: string; cls: string; dot: string }> }) {
  const m = meta[status] ?? meta.pending;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", m.cls)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
      {m.label}
    </span>
  );
}

export function ErrorBox({ onRetry, text = "No pudimos cargar la información." }: { onRetry: () => void; text?: string }) {
  return (
    <div className="panel flex flex-col items-center gap-3 p-10 text-center">
      <div className="font-display text-lg">Algo falló en la conexión</div>
      <p className="text-sm text-muted-foreground">{text}</p>
      <button onClick={onRetry} className="gold-btn rounded-md px-4 py-2 text-sm font-semibold" data-testid="button-retry">Reintentar</button>
    </div>
  );
}
