import { useEffect, useMemo, useState } from "react";
import { addDays, format } from "date-fns";
import { MessageCircle, MapPin, CalendarRange, StickyNote, Phone, Mail, Plus, CheckCircle2, Ban } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListAdminBookings,
  useCreateAdminBooking,
  useUpdateBookingStatus,
  useListVehicles,
  useGetBusinessSettings,
  getListAdminBookingsQueryKey,
  getGetAdminDashboardQueryKey,
  getListVehiclesQueryKey,
  type BookingWithVehicle,
  type BookingStatusUpdateStatus,
  type AdminBookingInputStatus,
  type PricingTier,
} from "@workspace/api-client-react";
import { Shell, StatusPill, ErrorBox } from "@/components/shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { usd, fmtDate, STATUS_META, errMsg } from "@/lib/fray";

const FILTERS = ["all", "pending", "confirmed", "active", "completed", "cancelled"] as const;
const FILTER_LABEL: Record<string, string> = { all: "Todas", pending: "Pendientes", confirmed: "Confirmadas", active: "En curso", completed: "Completadas", cancelled: "Canceladas" };

export default function Bookings() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [selected, setSelected] = useState<BookingWithVehicle | null>(null);
  const [creating, setCreating] = useState(false);
  const params = filter === "all" ? undefined : { status: filter };
  const { data, isLoading, isError, refetch } = useListAdminBookings(params);

  return (
    <Shell
      title="Bandeja de reservas"
      kicker="Coordinadas por WhatsApp y manuales"
      actions={
        <button
          onClick={() => setCreating(true)}
          data-testid="button-new-booking"
          className="gold-btn flex items-center gap-2 rounded-md px-4 py-2 text-sm font-bold"
        >
          <Plus className="h-4 w-4" />
          <span>Nueva reserva</span>
        </button>
      }
    >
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

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto border-amber-400/15 bg-[#100e0b]/95 backdrop-blur-xl">
          {creating && <NewBookingDialog onDone={() => setCreating(false)} />}
        </DialogContent>
      </Dialog>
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

function calcDays(start: string, end: string): number {
  const [sy, sm, sd] = start.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  const diff = Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86_400_000);
  return Math.max(1, diff === 0 ? 1 : diff);
}

function calcAdminQuote(
  baseDailyUsd: number,
  days: number,
  vehicleTiers?: PricingTier[] | null,
  globalTiers?: PricingTier[] | null,
) {
  const source =
    Array.isArray(vehicleTiers) && vehicleTiers.length > 0
      ? vehicleTiers
      : Array.isArray(globalTiers)
        ? globalTiers
        : [];
  const sorted = [...source].sort((a, b) => a.minDays - b.minDays);
  let applied: PricingTier | null = null;
  for (const t of sorted) {
    if (days >= t.minDays) applied = t;
  }
  let daily = baseDailyUsd;
  if (applied) {
    daily =
      applied.mode === "discount_percent"
        ? Number((baseDailyUsd * (1 - applied.value / 100)).toFixed(2))
        : Number(applied.value.toFixed(2));
  }
  return {
    daily,
    total: Number((daily * days).toFixed(2)),
    hasDiscount: daily < baseDailyUsd,
  };
}

function NewBookingDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateAdminBooking();
  const { data: settings } = useGetBusinessSettings();
  const allVehicles = useListVehicles();

  const today = format(new Date(), "yyyy-MM-dd");
  const defaultEnd = format(addDays(new Date(), settings?.minRentalDays ?? 4), "yyyy-MM-dd");

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [pickupLocation, setPickupLocation] = useState("Oficina Fray Rent Car");
  const [status, setStatus] = useState<AdminBookingInputStatus>("confirmed");
  const [customTotal, setCustomTotal] = useState("");
  const [notes, setNotes] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    if (settings?.pickupLocations?.length) {
      setPickupLocation((cur) =>
        settings.pickupLocations.includes(cur) ? cur : settings.pickupLocations[0],
      );
    }
  }, [settings]);

  const validRange = Boolean(startDate && endDate && endDate >= startDate);
  const availableQuery = useListVehicles(
    validRange ? { startDate, endDate } : undefined,
    { query: { enabled: validRange } },
  );

  const availableIds = useMemo(
    () => new Set((availableQuery.data ?? []).map((v) => v.id)),
    [availableQuery.data],
  );
  const days = validRange ? calcDays(startDate, endDate) : 0;

  const selectedVehicle = useMemo(
    () => (allVehicles.data ?? []).find((v) => v.id === vehicleId) ?? null,
    [allVehicles.data, vehicleId],
  );
  const selectedIsFree = vehicleId !== null && availableIds.has(vehicleId);
  const selectedQuote = useMemo(
    () =>
      selectedVehicle && days > 0
        ? calcAdminQuote(
            selectedVehicle.pricePerDayUsd,
            days,
            selectedVehicle.pricingTiers,
            settings?.defaultPricingTiers,
          )
        : null,
    [selectedVehicle, days, settings?.defaultPricingTiers],
  );

  const submit = () => {
    if (!validRange) {
      toast({ title: "Fechas inválidas", description: "La devolución debe ser igual o posterior a la entrega.", variant: "destructive" });
      return;
    }
    if (!vehicleId) {
      toast({ title: "Selecciona un vehículo", description: "Elige un vehículo disponible para esas fechas.", variant: "destructive" });
      return;
    }
    if (customerName.trim().length < 2 || customerPhone.trim().length < 7) {
      toast({ title: "Faltan datos del cliente", description: "Nombre y teléfono/WhatsApp son obligatorios.", variant: "destructive" });
      return;
    }
    const parsedCustom = customTotal.trim() ? Number(customTotal) : null;
    if (parsedCustom !== null && (!(parsedCustom >= 1) || !Number.isFinite(parsedCustom))) {
      toast({ title: "Total inválido", description: "Ingresa un monto válido en USD o déjalo vacío para usar la tarifa calculada.", variant: "destructive" });
      return;
    }

    create.mutate(
      {
        data: {
          vehicleId,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || null,
          startDate,
          endDate,
          pickupLocation: pickupLocation.trim() || "Oficina Fray Rent Car",
          status,
          customTotalUsd: parsedCustom,
          notes: notes.trim(),
          adminNotes: adminNotes.trim(),
        },
      },
      {
        onSuccess: (created) => {
          qc.invalidateQueries({ queryKey: getListAdminBookingsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetAdminDashboardQueryKey() });
          qc.invalidateQueries({ queryKey: getListVehiclesQueryKey() });
          toast({
            title: `Reserva ${created.bookingCode} creada`,
            description:
              status === "confirmed" || status === "active"
                ? "Las fechas quedaron bloqueadas automáticamente en el calendario."
                : "Registrada como pendiente.",
          });
          onDone();
        },
        onError: (e) => toast({ title: "No se pudo crear la reserva", description: errMsg(e), variant: "destructive" }),
      },
    );
  };

  return (
    <div className="space-y-5">
      <DialogHeader>
        <div className="tick">Registro manual + disponibilidad</div>
        <DialogTitle className="font-display text-2xl">Nueva reserva</DialogTitle>
      </DialogHeader>

      <div className="space-y-3 rounded-xl border border-gold/25 bg-gold/5 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="tick text-gold">1. Fechas y disponibilidad</span>
          {validRange && (
            <span className="font-mono text-xs text-gold">
              {days} {days === 1 ? "día" : "días"} ·{" "}
              {availableQuery.isLoading
                ? "consultando…"
                : `${availableQuery.data?.length ?? 0} de ${allVehicles.data?.length ?? 0} libres`}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="tick mb-1 block !text-[9px]">Entrega</span>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                const next = e.target.value;
                setStartDate(next);
                if (endDate && next && endDate < next) setEndDate(next);
              }}
              className="bg-background font-mono text-sm"
              data-testid="input-booking-start"
            />
          </label>
          <label className="block">
            <span className="tick mb-1 block !text-[9px]">Devolución</span>
            <Input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-background font-mono text-sm"
              data-testid="input-booking-end"
            />
          </label>
        </div>

        <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {allVehicles.isLoading ? (
            <Skeleton className="h-14 bg-muted" />
          ) : (
            (allVehicles.data ?? []).map((v) => {
              const isFree = availableIds.has(v.id);
              const q = days > 0 ? calcAdminQuote(v.pricePerDayUsd, days, v.pricingTiers, settings?.defaultPricingTiers) : null;
              const picked = vehicleId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={!isFree && status !== "pending"}
                  onClick={() => setVehicleId(v.id)}
                  data-testid={`pick-vehicle-${v.id}`}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition",
                    picked
                      ? "border-gold bg-gold/15"
                      : isFree
                        ? "border-border bg-background/70 hover:border-gold/50"
                        : "border-destructive/25 bg-destructive/5 opacity-60",
                  )}
                >
                  {v.photos[0] ? (
                    <img src={v.photos[0]} alt="" className="h-10 w-14 shrink-0 rounded object-cover" />
                  ) : (
                    <div className="h-10 w-14 shrink-0 rounded bg-muted" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{v.name}</div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {isFree ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" /> Disponible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-destructive">
                          <Ban className="h-3 w-3" /> Ocupado en estas fechas
                        </span>
                      )}
                      <span>· {usd(q?.daily ?? v.pricePerDayUsd)}/día</span>
                    </div>
                  </div>
                  {q && (
                    <div className="text-right">
                      <div className="font-mono text-sm font-bold text-gold">{usd(q.total)}</div>
                      {q.hasDiscount && <div className="text-[10px] text-emerald-400">con dto.</div>}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="tick mb-1 block !text-[9px]">Nombre del cliente</span>
          <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Ej: Carlos Pérez" data-testid="input-booking-customer-name" />
        </label>
        <label className="block">
          <span className="tick mb-1 block !text-[9px]">Teléfono / WhatsApp</span>
          <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Ej: 8095550101" className="font-mono" data-testid="input-booking-customer-phone" />
        </label>
        <label className="block">
          <span className="tick mb-1 block !text-[9px]">Punto de entrega</span>
          <Input
            list="pickup-location-options"
            value={pickupLocation}
            onChange={(e) => setPickupLocation(e.target.value)}
            placeholder="Aeropuerto SDQ, Oficina…"
            data-testid="input-booking-pickup"
          />
          <datalist id="pickup-location-options">
            {(settings?.pickupLocations ?? []).map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
        </label>
        <label className="block">
          <span className="tick mb-1 block !text-[9px]">Estado inicial</span>
          <Select value={status} onValueChange={(v) => setStatus(v as AdminBookingInputStatus)}>
            <SelectTrigger data-testid="select-booking-status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="confirmed">Confirmada (bloquea fechas)</SelectItem>
              <SelectItem value="active">En curso (entregado)</SelectItem>
              <SelectItem value="pending">Pendiente</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <label className="block">
          <span className="tick mb-1 block !text-[9px]">Total acordado USD (opcional)</span>
          <Input
            type="number"
            min={1}
            step="0.01"
            value={customTotal}
            onChange={(e) => setCustomTotal(e.target.value)}
            placeholder={selectedQuote ? `Automático: $${selectedQuote.total}` : "Calculado automáticamente"}
            className="font-mono"
            data-testid="input-booking-custom-total"
          />
        </label>
        <label className="block">
          <span className="tick mb-1 block !text-[9px]">Correo (opcional)</span>
          <Input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="cliente@correo.com" />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="tick mb-1 block !text-[9px]">Notas del cliente</span>
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Vuelo, hora de llegada, silla de bebé…" />
        </label>
        <label className="block">
          <span className="tick mb-1 block !text-[9px]">Notas internas</span>
          <Textarea rows={2} value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} placeholder="Depósito, acuerdo especial…" />
        </label>
      </div>

      {vehicleId && !selectedIsFree && status !== "pending" && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          El vehículo seleccionado está ocupado en estas fechas. Elige otro disponible o guarda como Pendiente.
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" onClick={onDone} className="rounded-md border border-border px-4 py-2 text-sm">Cancelar</button>
        <button
          type="button"
          onClick={submit}
          disabled={create.isPending}
          data-testid="button-submit-new-booking"
          className="gold-btn rounded-md px-5 py-2 text-sm font-bold disabled:opacity-50"
        >
          {create.isPending ? "Guardando…" : "Guardar reserva"}
        </button>
      </div>
    </div>
  );
}
