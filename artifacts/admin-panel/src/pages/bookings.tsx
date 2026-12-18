import { useState } from "react";
import { MessageCircle, MapPin, CalendarRange, StickyNote, Phone, Mail } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListAdminBookings, useUpdateBookingStatus, getListAdminBookingsQueryKey, getGetAdminDashboardQueryKey,
  type BookingWithVehicle, type BookingStatusUpdateStatus,
} from "@workspace/api-client-react";
import { Shell, StatusPill, ErrorBox } from "@/components/shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { usd, fmtDate, STATUS_META, errMsg } from "@/lib/fray";

const FILTERS = ["all", "pending", "confirmed", "active", "completed", "cancelled"] as const;
const FILTER_LABEL: Record<string, string> = { all: "Todas", pending: "Pendientes", confirmed: "Confirmadas", active: "En curso", completed: "Completadas", cancelled: "Canceladas" };

export default function Bookings() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [selected, setSelected] = useState<BookingWithVehicle | null>(null);
  const params = filter === "all" ? undefined : { status: filter };
  const { data, isLoading, isError, refetch } = useListAdminBookings(params);

  return (
    <Shell title="Bandeja de reservas" kicker="Coordinadas por WhatsApp">
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-lg border border-amber-400/15 bg-[#100e0b]/95 backdrop-blur-xl p-1">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} data-testid={`filter-${f}`}
            className={cn("whitespace-nowrap rounded-md px-3.5 py-1.5 text-sm font-medium transition", filter === f ? "bg-gold text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {FILTER_LABEL[f]}
          </button>
        ))}
      </div>

      {isError ? <ErrorBox onRetry={() => refetch()} /> : isLoading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 bg-muted" />)}</div>
      ) : !data?.length ? (
        <div className="panel panel-hair flex flex-col items-center gap-2 p-14 text-center">
          <CalendarRange className="h-8 w-8 text-gold/60" />
          <div className="font-display text-lg">Sin reservas {filter !== "all" ? FILTER_LABEL[filter].toLowerCase() : ""}</div>
          <p className="text-sm text-muted-foreground">Cuando entren nuevas solicitudes desde la app aparecerán aquí.</p>
        </div>
      ) : (
        <div className="panel panel-hair overflow-hidden">
          <div className="hidden grid-cols-[100px_1.3fr_1.2fr_1fr_90px_110px] gap-3 border-b border-border px-5 py-2.5 md:grid">
            {["Código", "Cliente", "Vehículo", "Fechas", "Total", "Estado"].map((h) => <span key={h} className="tick">{h}</span>)}
          </div>
          <div className="divide-y divide-border">
            {data.map((b) => (
              <button key={b.id} onClick={() => setSelected(b)} data-testid={`row-booking-${b.id}`}
                className="grid w-full grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5 text-left transition hover:bg-muted/50 md:grid-cols-[100px_1.3fr_1.2fr_1fr_90px_110px]">
                <span className="hidden font-mono text-xs text-gold md:block">{b.bookingCode}</span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{b.customerName}</div>
                  <div className="truncate text-xs text-muted-foreground md:hidden">{b.vehicleName} · {fmtDate(b.startDate, "d MMM")}</div>
                  <div className="hidden truncate font-mono text-xs text-muted-foreground md:block">{b.customerPhone}</div>
                </div>
                <div className="hidden min-w-0 items-center gap-2 md:flex">
                  {b.vehiclePhoto ? <img src={b.vehiclePhoto} alt="" className="h-8 w-12 rounded object-cover" /> : <div className="h-8 w-12 rounded bg-muted" />}
                  <span className="truncate text-sm">{b.vehicleName}</span>
                </div>
                <div className="hidden text-xs text-muted-foreground md:block">{fmtDate(b.startDate, "d MMM")} → {fmtDate(b.endDate, "d MMM")}<span className="ml-1 font-mono">({b.totalDays}d)</span></div>
                <div className="hidden font-mono text-sm md:block">{usd(b.totalUsd)}</div>
                <StatusPill status={b.status} meta={STATUS_META} />
              </button>
            ))}
          </div>
        </div>
      )}

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto border-amber-400/15 bg-[#100e0b]/95 backdrop-blur-xl sm:max-w-md">
          {selected && <BookingDetail key={selected.id} booking={selected} onDone={() => setSelected(null)} />}
        </SheetContent>
      </Sheet>
    </Shell>
  );
}

const NEXT: Record<string, BookingStatusUpdateStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["active", "cancelled", "pending"],
  active: ["completed", "cancelled"],
  completed: ["active"],
  cancelled: ["pending"],
};
const ACTION_LABEL: Record<string, string> = { confirmed: "Confirmar", active: "Marcar entregado", completed: "Completar", cancelled: "Cancelar", pending: "Volver a pendiente" };

function BookingDetail({ booking: b, onDone }: { booking: BookingWithVehicle; onDone: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [notes, setNotes] = useState(b.adminNotes || "");
  const [notify, setNotify] = useState(true);
  const update = useUpdateBookingStatus();

  const go = (status: BookingStatusUpdateStatus) => {
    update.mutate({ id: b.id, data: { status, adminNotes: notes, notifyCustomer: notify } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListAdminBookingsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetAdminDashboardQueryKey() });
        toast({ title: `Reserva ${STATUS_META[status].label.toLowerCase()}`, description: status === "confirmed" ? "Fechas bloqueadas en el calendario del vehículo." : b.bookingCode });
        onDone();
      },
      onError: (e) => toast({ title: "No se pudo actualizar", description: errMsg(e), variant: "destructive" }),
    });
  };

  return (
    <div className="space-y-5">
      <SheetHeader className="text-left">
        <div className="tick">{b.bookingCode}</div>
        <SheetTitle className="font-display text-2xl">{b.customerName}</SheetTitle>
        <div><StatusPill status={b.status} meta={STATUS_META} /></div>
      </SheetHeader>

      <a href={b.whatsappUrl} target="_blank" rel="noreferrer" data-testid="link-whatsapp"
        className="flex items-center justify-center gap-2 rounded-md bg-[hsl(142_50%_36%)] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110">
        <MessageCircle className="h-4 w-4" /> Abrir chat de WhatsApp
      </a>

      <div className="overflow-hidden rounded-lg border border-border">
        {b.vehiclePhoto && <img src={b.vehiclePhoto} alt="" className="aspect-[16/8] w-full object-cover" />}
        <div className="p-4">
          <div className="font-semibold">{b.vehicleName}</div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-muted p-2"><div className="font-mono text-lg">{b.totalDays}</div><div className="tick !text-[9px]">días</div></div>
            <div className="rounded-md bg-muted p-2"><div className="font-mono text-lg">{usd(b.pricePerDayUsd)}</div><div className="tick !text-[9px]">por día</div></div>
            <div className="rounded-md bg-gold/10 p-2"><div className="font-mono text-lg text-gold">{usd(b.totalUsd)}</div><div className="tick !text-[9px]">total</div></div>
          </div>
        </div>
      </div>

      <dl className="space-y-3 text-sm">
        <Row icon={CalendarRange} label="Fechas">{fmtDate(b.startDate)} → {fmtDate(b.endDate)}</Row>
        <Row icon={MapPin} label="Entrega">{b.pickupLocation}</Row>
        <Row icon={Phone} label="Teléfono"><span className="font-mono">{b.customerPhone}</span></Row>
        {b.customerEmail && <Row icon={Mail} label="Correo">{b.customerEmail}</Row>}
        {b.notes && <Row icon={StickyNote} label="Notas del cliente">{b.notes}</Row>}
      </dl>

      <div className="space-y-3 rounded-lg border border-border p-4">
        <label className="tick block">Notas internas</label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej: depósito recibido, entrega en lobby del hotel" className="bg-background" data-testid="input-admin-notes" />
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">Notificar al cliente</div>
            <div className="text-xs text-muted-foreground">Envía un aviso push a su app</div>
          </div>
          <Switch checked={notify} onCheckedChange={setNotify} data-testid="switch-notify" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {(NEXT[b.status] ?? []).map((s) => (
          <button key={s} disabled={update.isPending} onClick={() => go(s)} data-testid={`button-status-${s}`}
            className={cn("rounded-md px-3 py-2.5 text-sm font-semibold transition disabled:opacity-50",
              s === "cancelled" ? "border border-destructive/40 text-destructive hover:bg-destructive/10"
                : s === "pending" ? "border border-border text-muted-foreground hover:bg-muted"
                : "gold-btn")}>
            {update.isPending ? "Guardando…" : ACTION_LABEL[s]}
          </button>
        ))}
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
      <div><dt className="tick !text-[9px]">{label}</dt><dd>{children}</dd></div>
    </div>
  );
}
