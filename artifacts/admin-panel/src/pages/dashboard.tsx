import { Link } from "wouter";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { ArrowUpRight, CarFront, Clock3, KeyRound, DollarSign, Smartphone } from "lucide-react";
import { useGetAdminDashboard } from "@workspace/api-client-react";
import { Shell, StatusPill, ErrorBox } from "@/components/shell";
import { Skeleton } from "@/components/ui/skeleton";
import { usd, fmtDate, STATUS_META } from "@/lib/fray";

export default function Dashboard() {
  const { data, isLoading, isError, refetch } = useGetAdminDashboard();
  const today = fmtDate(new Date().toISOString(), "EEEE d 'de' MMMM");

  return (
    <Shell title="Resumen operativo" kicker={today}>
      {isError ? <ErrorBox onRetry={() => refetch()} /> : isLoading || !data ? (
        <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28 bg-muted" />)}</div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div className="panel panel-hair rise relative overflow-hidden p-6">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,hsl(40_56%_62%/0.18),transparent_65%)]" />
              <div className="tick flex items-center gap-2"><DollarSign className="h-3 w-3" />Ingresos estimados</div>
              <div className="mt-3 font-mono text-5xl font-semibold tracking-tight gold-text" data-testid="text-revenue">{usd(data.estimatedRevenueUsd)}</div>
              <p className="mt-2 text-sm text-muted-foreground">Reservas confirmadas, en curso y completadas, en USD.</p>
              <div className="mt-6 grid grid-cols-3 gap-4 border-t border-border pt-4">
                <Mini label="Confirmadas" value={data.confirmedBookings} />
                <Mini label="En curso" value={data.activeRentals} />
                <Mini label="Pendientes" value={data.pendingBookings} accent />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Stat icon={Clock3} label="Por confirmar" value={data.pendingBookings} href="/bookings" accent={data.pendingBookings > 0} />
              <Stat icon={CarFront} label="Disponibles" value={`${data.availableVehicles}/${data.totalVehicles}`} href="/fleet" />
              <Stat icon={KeyRound} label="Alquileres activos" value={data.activeRentals} href="/bookings" />
              <Stat icon={Smartphone} label="Dispositivos push" value={data.activePushDevices} href="/push" />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
          <div className="panel panel-hair rise p-5" style={{ animationDelay: "80ms" }}>
            <div className="tick">Distribución de reservas</div>
            {(() => {
              const pts = [
                { name: "Pendientes", value: data.pendingBookings, c: "#e3a24f" },
                { name: "Confirmadas", value: data.confirmedBookings, c: "#d6b26a" },
                { name: "En curso", value: data.activeRentals, c: "#5cbf8f" },
                { name: "Flota libre", value: data.availableVehicles, c: "#7f97a6" },
              ];
              const total = pts.reduce((a, b) => a + b.value, 0);
              return (
                <div className="mt-2 flex items-center gap-4">
                  <div className="relative h-44 w-44 shrink-0">
                    <ResponsiveContainer><PieChart>
                      <Pie data={total ? pts : [{ name: "Sin datos", value: 1, c: "#2a251e" }]} dataKey="value" innerRadius={52} outerRadius={78} paddingAngle={3} stroke="none">
                        {(total ? pts : [{ c: "#2a251e" }]).map((p, i) => <Cell key={i} fill={p.c} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: "#15130f", border: "1px solid #3a3125", borderRadius: 8, fontSize: 12 }} itemStyle={{ color: "#f4efe6" }} />
                    </PieChart></ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><div className="font-mono text-2xl">{total}</div><div className="tick !text-[8px]">total</div></div></div>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {pts.map((p) => <li key={p.name} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: p.c }} /><span className="text-muted-foreground">{p.name}</span><span className="ml-auto font-mono">{p.value}</span></li>)}
                  </ul>
                </div>
              );
            })()}
          </div>
          <div className="panel rise overflow-hidden" style={{ animationDelay: "120ms" }}>
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-display text-lg font-bold">Reservas recientes</h2>
              <Link href="/bookings" className="flex items-center gap-1 text-xs font-semibold text-gold hover:underline" data-testid="link-all-bookings">Ver bandeja <ArrowUpRight className="h-3.5 w-3.5" /></Link>
            </div>
            {data.recentBookings.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">Aún no llegan reservas. Cuando un cliente reserve desde la app, aparecerá aquí.</div>
            ) : (
              <div className="divide-y divide-border">
                {data.recentBookings.map((b) => (
                  <Link key={b.id} href="/bookings" className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5 transition hover:bg-muted/50 md:grid-cols-[120px_1.4fr_1fr_90px_auto]" data-testid={`row-recent-${b.id}`}>
                    <span className="hidden w-fit rounded-full border border-amber-400/25 bg-amber-400/5 px-2 py-0.5 font-mono text-[11px] text-gold md:block">{b.bookingCode}</span>
                    <div className="flex min-w-0 items-center gap-3">
                      {b.vehiclePhoto ? <img src={b.vehiclePhoto} alt="" className="h-10 w-14 shrink-0 rounded-md object-cover ring-1 ring-white/10" /> : <div className="h-10 w-14 shrink-0 rounded-md bg-muted" />}
                      <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{b.customerName}</div>
                      <div className="truncate text-xs text-muted-foreground">{b.vehicleName}</div>
                    </div></div>
                    <div className="hidden text-xs text-muted-foreground md:block">{fmtDate(b.startDate, "d MMM")} → {fmtDate(b.endDate, "d MMM")} · {b.totalDays} d</div>
                    <div className="hidden font-mono text-sm md:block">{usd(b.totalUsd)}</div>
                    <StatusPill status={b.status} meta={STATUS_META} />
                  </Link>
                ))}
              </div>
            )}
          </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Mini({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div>
      <div className={`font-mono text-2xl font-semibold ${accent ? "text-[hsl(var(--warn))]" : ""}`}>{value}</div>
      <div className="tick !text-[9px]">{label}</div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, href, accent }: { icon: typeof CarFront; label: string; value: number | string; href: string; accent?: boolean }) {
  return (
    <Link href={href} className="panel panel-hair rise group flex hover:-translate-y-0.5 flex-col justify-between p-4 transition hover:border-gold/40" data-testid={`stat-${href.slice(1)}-${label}`}>
      <div className="flex items-center justify-between">
        <Icon className={`h-4 w-4 ${accent ? "text-[hsl(var(--warn))]" : "text-gold"}`} />
        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
      </div>
      <div className="mt-4">
        <div className="font-mono text-3xl font-semibold">{value}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
      </div>
    </Link>
  );
}
