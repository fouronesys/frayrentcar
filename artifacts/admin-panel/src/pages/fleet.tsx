import { useMemo, useRef, useState } from "react";
import { Plus, Pencil, Trash2, CalendarX2, CalendarSearch, Star, Upload, X, Search, CarFront, Users, Cog, Fuel } from "lucide-react";
import { addDays, format } from "date-fns";
import { es } from "date-fns/locale";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListVehicles, useCreateVehicle, useUpdateVehicle, useDeleteVehicle,
  useGetVehicleAvailability, useListVehicleBlocks, useCreateVehicleBlock, useDeleteVehicleBlock,
  getListVehiclesQueryKey, getGetVehicleAvailabilityQueryKey, getListVehicleBlocksQueryKey, getGetAdminDashboardQueryKey,
  type Vehicle, type VehicleInput, type VehicleInputCategory, type VehicleInputTransmission, type VehicleInputFuelType,
} from "@workspace/api-client-react";
import { Shell, ErrorBox } from "@/components/shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { usd, fmtDate, CATEGORY_LABEL, TRANSMISSION_LABEL, FUEL_LABEL, useFileUploader, errMsg } from "@/lib/fray";
import { PricingTiersEditor } from "@/components/pricing-tiers-editor";

export default function Fleet() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data, isLoading, isError, refetch } = useListVehicles();
  const update = useUpdateVehicle();
  const del = useDeleteVehicle();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [availStart, setAvailStart] = useState("");
  const [availEnd, setAvailEnd] = useState("");
  const [editing, setEditing] = useState<Vehicle | "new" | null>(null);
  const [calendarFor, setCalendarFor] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState<Vehicle | null>(null);

  const hasValidRange = Boolean(availStart && availEnd && availEnd >= availStart);
  const availableQuery = useListVehicles(
    hasValidRange ? { startDate: availStart, endDate: availEnd } : undefined,
    { query: { enabled: hasValidRange } },
  );
  const activeSource = hasValidRange ? availableQuery.data : data;

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getListVehiclesQueryKey() });
    qc.invalidateQueries({ queryKey: getGetAdminDashboardQueryKey() });
  };

  const list = useMemo(() => (activeSource ?? []).filter((v) =>
    (cat === "all" || v.category === cat) && `${v.name} ${v.brand} ${v.model}`.toLowerCase().includes(q.toLowerCase())), [activeSource, q, cat]);

  const toggle = (v: Vehicle, patch: Partial<Pick<Vehicle, "isAvailable" | "isFeatured">>) =>
    update.mutate({ id: v.id, data: patch }, {
      onSuccess: () => { invalidate(); toast({ title: patch.isAvailable === false ? "Vehículo pausado" : patch.isAvailable ? "Vehículo activo" : "Destacado actualizado" }); },
      onError: (e) => toast({ title: "Error", description: errMsg(e), variant: "destructive" }),
    });

  return (
    <Shell title="Flota y disponibilidad" kicker={data ? `${data.length} vehículos · tarifas en USD` : "Tarifas en USD"}
      actions={<button onClick={() => setEditing("new")} data-testid="button-new-vehicle" className="gold-btn flex items-center gap-2 rounded-md px-4 py-2 text-sm font-bold"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Nuevo vehículo</span></button>}>
      <div className="mb-4 rounded-xl border border-amber-400/20 bg-[#100e0b]/95 p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex items-center gap-2 text-sm font-medium text-gold lg:pb-2">
            <CalendarSearch className="h-4 w-4 shrink-0" />
            <span>Buscar disponibilidad</span>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-2 sm:max-w-md">
            <div>
              <span className="tick mb-1 block !text-[9px]">Desde</span>
              <Input
                type="date"
                value={availStart}
                onChange={(e) => {
                  const next = e.target.value;
                  setAvailStart(next);
                  if (availEnd && next && availEnd < next) setAvailEnd(next);
                }}
                className="bg-background font-mono text-xs"
                data-testid="input-fleet-avail-start"
              />
            </div>
            <div>
              <span className="tick mb-1 block !text-[9px]">Hasta</span>
              <Input
                type="date"
                value={availEnd}
                min={availStart || undefined}
                onChange={(e) => setAvailEnd(e.target.value)}
                className="bg-background font-mono text-xs"
                data-testid="input-fleet-avail-end"
              />
            </div>
          </div>
          {hasValidRange && (
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              <span className="rounded-md border border-gold/30 bg-gold/10 px-2.5 py-1.5 text-xs font-medium text-gold">
                {availableQuery.isLoading
                  ? "Consultando…"
                  : `${availableQuery.data?.length ?? 0} de ${data?.length ?? 0} libres (${fmtDate(availStart, "d MMM")} → ${fmtDate(availEnd, "d MMM")})`}
              </span>
              <button
                type="button"
                onClick={() => { setAvailStart(""); setAvailEnd(""); }}
                className="flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition hover:border-gold/40 hover:text-foreground"
                data-testid="button-clear-fleet-avail"
              >
                <X className="h-3.5 w-3.5" />
                Limpiar
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, marca o modelo" className="bg-card pl-9" data-testid="input-search-fleet" />
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-lg border border-amber-400/15 bg-[#100e0b]/95 backdrop-blur-xl p-1">
          {["all", ...Object.keys(CATEGORY_LABEL)].map((c) => (
            <button key={c} onClick={() => setCat(c)} data-testid={`filter-cat-${c}`} className={cn("whitespace-nowrap rounded-md px-3 py-1 text-sm transition", cat === c ? "bg-gold text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground")}>
              {c === "all" ? "Todas" : CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
      </div>

      {isError ? <ErrorBox onRetry={() => refetch()} /> : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-80 bg-muted" />)}</div>
      ) : list.length === 0 ? (
        <div className="panel panel-hair flex flex-col items-center gap-3 p-14 text-center">
          <CarFront className="h-10 w-10 text-gold/60" />
          <div className="font-display text-xl">{data?.length ? "Ningún vehículo coincide" : "Tu vitrina está vacía"}</div>
          <p className="text-sm text-muted-foreground">{data?.length ? "Prueba otra búsqueda o categoría." : "Agrega el primer vehículo con fotos y tarifa diaria."}</p>
          {!data?.length && <button onClick={() => setEditing("new")} className="gold-btn mt-2 rounded-md px-4 py-2 text-sm font-bold">Agregar vehículo</button>}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((v, i) => (
            <article key={v.id} className={cn("panel panel-hair rise group overflow-hidden transition hover:-translate-y-1 hover:border-gold/35", !v.isAvailable && "opacity-70")} style={{ animationDelay: `${i * 40}ms` }} data-testid={`card-vehicle-${v.id}`}>
              <div className="relative aspect-[16/10] overflow-hidden bg-[radial-gradient(ellipse_at_center,hsl(36_10%_14%),hsl(30_8%_6%))]">
                {v.photos[0] ? <img src={v.photos[0]} alt={v.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  : <div className="grid h-full place-items-center font-display text-3xl font-bold text-muted-foreground/25">{v.brand}</div>}
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <span className="rounded-full border border-gold/40 bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-gold backdrop-blur">{CATEGORY_LABEL[v.category]}</span>
                  {!v.isAvailable && <span className="rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-[hsl(var(--warn))]">Pausado</span>}
                </div>
                <button onClick={() => toggle(v, { isFeatured: !v.isFeatured })} title="Destacar" data-testid={`button-feature-${v.id}`}
                  className={cn("absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/60 backdrop-blur transition", v.isFeatured ? "text-gold" : "text-white/50 hover:text-white")}>
                  <Star className={cn("h-4 w-4", v.isFeatured && "fill-current")} />
                </button>
                {v.photos.length > 1 && <span className="absolute bottom-3 right-3 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px]">{v.photos.length} fotos</span>}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-lg font-bold">{v.name}</h3>
                    <div className="text-xs text-muted-foreground">{v.brand} {v.model} · {v.year}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-semibold text-gold">{usd(v.pricePerDayUsd)}</div>
                    <div className="tick !text-[9px]">por día</div>
                  </div>
                </div>
                <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{v.seats}</span>
                  <span className="flex items-center gap-1"><Cog className="h-3.5 w-3.5" />{TRANSMISSION_LABEL[v.transmission]}</span>
                  <span className="flex items-center gap-1"><Fuel className="h-3.5 w-3.5" />{FUEL_LABEL[v.fuelType]}</span>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
                  <label className="flex flex-1 items-center gap-2 text-xs text-muted-foreground">
                    <Switch checked={v.isAvailable} onCheckedChange={(c) => toggle(v, { isAvailable: c })} data-testid={`switch-available-${v.id}`} />
                    {v.isAvailable ? "Activo" : "Pausado"}
                  </label>
                  <IconBtn title="Calendario" onClick={() => setCalendarFor(v)} testId={`button-calendar-${v.id}`}><CalendarX2 className="h-4 w-4" /></IconBtn>
                  <IconBtn title="Editar" onClick={() => setEditing(v)} testId={`button-edit-${v.id}`}><Pencil className="h-4 w-4" /></IconBtn>
                  <IconBtn title="Eliminar" danger onClick={() => setDeleting(v)} testId={`button-delete-${v.id}`}><Trash2 className="h-4 w-4" /></IconBtn>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] max-w-3xl overflow-y-auto border-amber-400/15 bg-[#100e0b]/95 backdrop-blur-xl">
          {editing && <VehicleEditor key={editing === "new" ? "new" : editing.id} vehicle={editing === "new" ? null : editing} onDone={() => { setEditing(null); invalidate(); }} />}
        </DialogContent>
      </Dialog>

      <Sheet open={!!calendarFor} onOpenChange={(o) => !o && setCalendarFor(null)}>
        <SheetContent className="w-full overflow-y-auto border-amber-400/15 bg-[#100e0b]/95 backdrop-blur-xl sm:max-w-lg">
          {calendarFor && <AvailabilityPanel vehicle={calendarFor} />}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="border-amber-400/15 bg-[#100e0b]/95 backdrop-blur-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Eliminar {deleting?.name}</AlertDialogTitle>
            <AlertDialogDescription>Se quitará de la flota y de la app. Esta acción no se puede deshacer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancelar</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-delete" className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleting && del.mutate({ id: deleting.id }, {
                onSuccess: () => { invalidate(); toast({ title: "Vehículo eliminado" }); setDeleting(null); },
                onError: (e) => toast({ title: "No se pudo eliminar", description: errMsg(e), variant: "destructive" }),
              })}>Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Shell>
  );
}

function IconBtn({ children, onClick, title, danger, testId }: { children: React.ReactNode; onClick: () => void; title: string; danger?: boolean; testId: string }) {
  return <button title={title} onClick={onClick} data-testid={testId} className={cn("grid h-8 w-8 place-items-center rounded-md border border-border text-muted-foreground transition", danger ? "hover:border-destructive/50 hover:text-destructive" : "hover:border-gold/50 hover:text-gold")}>{children}</button>;
}

type EditorState = Omit<VehicleInput, "year" | "seats" | "doors" | "pricePerDayUsd" | "depositUsd"> & { year: string; seats: string; doors: string; pricePerDayUsd: string; depositUsd: string };

function VehicleEditor({ vehicle, onDone }: { vehicle: Vehicle | null; onDone: () => void }) {
  const { toast } = useToast();
  const create = useCreateVehicle();
  const update = useUpdateVehicle();
  const { upload } = useFileUploader();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [feat, setFeat] = useState("");
  const [f, setF] = useState<EditorState>(() => ({
    name: vehicle?.name ?? "", brand: vehicle?.brand ?? "", model: vehicle?.model ?? "", year: String(vehicle?.year ?? new Date().getFullYear()),
    category: (vehicle?.category ?? "suv") as VehicleInputCategory, transmission: (vehicle?.transmission ?? "automatica") as VehicleInputTransmission,
    fuelType: (vehicle?.fuelType ?? "gasolina") as VehicleInputFuelType, seats: String(vehicle?.seats ?? 5), doors: String(vehicle?.doors ?? 4),
    hasAc: vehicle?.hasAc ?? true, pricePerDayUsd: String(vehicle?.pricePerDayUsd ?? ""), depositUsd: vehicle?.depositUsd != null ? String(vehicle.depositUsd) : "",
    pricingTiers: vehicle?.pricingTiers ?? [],
    description: vehicle?.description ?? "", features: vehicle?.features ?? [], photos: vehicle?.photos ?? [],
    isAvailable: vehicle?.isAvailable ?? true, isFeatured: vehicle?.isFeatured ?? false,
  }));
  const set = <K extends keyof EditorState>(k: K, v: EditorState[K]) => setF((s) => ({ ...s, [k]: v }));
  const pending = create.isPending || update.isPending;

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const arr = Array.from(files);
    setUploading(arr.length);
    const urls: string[] = [];
    for (const file of arr) {
      try { urls.push(await upload(file)); } catch (e) { toast({ title: `Error con ${file.name}`, description: errMsg(e), variant: "destructive" }); }
      setUploading((n) => n - 1);
    }
    setF((s) => ({ ...s, photos: [...(s.photos ?? []), ...urls] }));
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = () => {
    const price = Number(f.pricePerDayUsd);
    if (!f.name.trim() || !f.brand.trim() || !f.model.trim() || !(price >= 1)) {
      toast({ title: "Faltan datos", description: "Nombre, marca, modelo y tarifa diaria son obligatorios.", variant: "destructive" });
      return;
    }
    const payload: VehicleInput = {
      ...f, year: Number(f.year), seats: Number(f.seats), doors: Number(f.doors), pricePerDayUsd: price,
      depositUsd: f.depositUsd === "" ? null : Number(f.depositUsd),
    };
    const opts = {
      onSuccess: () => { toast({ title: vehicle ? "Vehículo actualizado" : "Vehículo agregado a la flota" }); onDone(); },
      onError: (e: unknown) => toast({ title: "No se pudo guardar", description: errMsg(e), variant: "destructive" }),
    };
    if (vehicle) update.mutate({ id: vehicle.id, data: payload }, opts);
    else create.mutate({ data: payload }, opts);
  };

  return (
    <div className="space-y-6">
      <DialogHeader><DialogTitle className="font-display text-2xl">{vehicle ? `Editar ${vehicle.name}` : "Nuevo vehículo"}</DialogTitle></DialogHeader>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="tick">Fotos ({(f.photos ?? []).length})</div>
          {(f.photos ?? []).length > 0 && (
            <button
              type="button"
              onClick={() => set("photos", [])}
              className="flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive transition hover:bg-destructive/20"
              data-testid="button-clear-all-photos"
            >
              <Trash2 className="h-3 w-3" />
              Eliminar todas
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {(f.photos ?? []).map((p, i) => (
            <div key={p + i} className="group relative aspect-[4/3] overflow-hidden rounded-md border border-border bg-muted/40">
              <img src={p} alt="" className="h-full w-full object-cover" />
              {i === 0 && (
                <span className="absolute left-1 top-1 rounded bg-gold px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                  Portada
                </span>
              )}
              <button
                type="button"
                title="Eliminar foto"
                onClick={() => set("photos", (f.photos ?? []).filter((_, j) => j !== i))}
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/80 text-destructive ring-1 ring-destructive/50 transition hover:bg-destructive hover:text-white"
                data-testid={`button-remove-photo-${i}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => set("photos", [p, ...(f.photos ?? []).filter((_, j) => j !== i)])}
                  className="absolute bottom-1 left-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-medium text-foreground ring-1 ring-white/15 transition hover:border-gold hover:text-gold"
                >
                  Hacer portada
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading > 0} data-testid="button-upload-photos"
            className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-md border border-dashed border-gold/40 text-xs text-gold transition hover:bg-gold/5 disabled:opacity-60">
            <Upload className="h-4 w-4" />{uploading > 0 ? `Subiendo ${uploading}…` : "Subir fotos"}
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <L label="Nombre público" className="sm:col-span-3"><Input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Hyundai Tucson 2024" data-testid="input-name" /></L>
        <L label="Marca"><Input value={f.brand} onChange={(e) => set("brand", e.target.value)} data-testid="input-brand" /></L>
        <L label="Modelo"><Input value={f.model} onChange={(e) => set("model", e.target.value)} data-testid="input-model" /></L>
        <L label="Año"><Input type="number" value={f.year} onChange={(e) => set("year", e.target.value)} className="font-mono" data-testid="input-year" /></L>
        <L label="Categoría"><Sel value={f.category} onChange={(v) => set("category", v as VehicleInputCategory)} options={CATEGORY_LABEL} testId="select-category" /></L>
        <L label="Transmisión"><Sel value={f.transmission} onChange={(v) => set("transmission", v as VehicleInputTransmission)} options={TRANSMISSION_LABEL} testId="select-transmission" /></L>
        <L label="Combustible"><Sel value={f.fuelType} onChange={(v) => set("fuelType", v as VehicleInputFuelType)} options={FUEL_LABEL} testId="select-fuel" /></L>
        <L label="Asientos"><Input type="number" min={2} max={15} value={f.seats} onChange={(e) => set("seats", e.target.value)} className="font-mono" data-testid="input-seats" /></L>
        <L label="Puertas"><Input type="number" min={2} max={6} value={f.doors} onChange={(e) => set("doors", e.target.value)} className="font-mono" data-testid="input-doors" /></L>
        <L label="Aire acondicionado"><div className="flex h-9 items-center"><Switch checked={!!f.hasAc} onCheckedChange={(c) => set("hasAc", c)} data-testid="switch-ac" /></div></L>
      </div>

      <div className="grid gap-4 rounded-lg border border-gold/25 bg-gold/5 p-4 sm:grid-cols-2">
        <L label="Tarifa diaria (USD)"><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gold">$</span><Input type="number" min={1} value={f.pricePerDayUsd} onChange={(e) => set("pricePerDayUsd", e.target.value)} className="pl-7 font-mono text-lg" data-testid="input-price" /></div></L>
        <L label="Depósito (USD, opcional)"><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span><Input type="number" min={0} value={f.depositUsd} onChange={(e) => set("depositUsd", e.target.value)} className="pl-7 font-mono" data-testid="input-deposit" /></div></L>
      </div>

      <div className="rounded-lg border border-border bg-card/50 p-4">
        <div className="tick mb-2">Descuentos o tarifa especial por días (solo este vehículo)</div>
        <PricingTiersEditor
          tiers={f.pricingTiers ?? []}
          onChange={(next) => set("pricingTiers", next)}
          basePriceUsd={Number(f.pricePerDayUsd) || undefined}
          helperText="Si lo dejas vacío, hereda las reglas globales de Ajustes. Si agregas tramos aquí, reemplazan las globales para este vehículo."
        />
      </div>

      <L label="Descripción"><Textarea rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="Ideal para recorrer la costa este con familia." data-testid="input-description" /></L>

      <div>
        <div className="tick mb-2">Características</div>
        <div className="flex flex-wrap gap-2">
          {(f.features ?? []).map((x, i) => (
            <span key={x + i} className="flex items-center gap-1 rounded-full border border-border bg-muted py-1 pl-3 pr-1.5 text-xs">
              {x}<button onClick={() => set("features", (f.features ?? []).filter((_, j) => j !== i))} className="rounded-full p-0.5 hover:text-destructive"><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = feat.trim(); if (v) { set("features", [...(f.features ?? []), v]); setFeat(""); } }}>
          <Input value={feat} onChange={(e) => setFeat(e.target.value)} placeholder="Apple CarPlay, cámara de reversa…" data-testid="input-feature" />
          <button type="submit" className="rounded-md border border-border px-3 text-sm hover:border-gold/50" data-testid="button-add-feature"><Plus className="h-4 w-4" /></button>
        </form>
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm"><Switch checked={!!f.isAvailable} onCheckedChange={(c) => set("isAvailable", c)} data-testid="switch-is-available" />Visible y disponible</label>
        <label className="flex items-center gap-2 text-sm"><Switch checked={!!f.isFeatured} onCheckedChange={(c) => set("isFeatured", c)} data-testid="switch-is-featured" />Destacado en la app</label>
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button onClick={onDone} className="rounded-md border border-border px-4 py-2 text-sm" data-testid="button-cancel-editor">Cancelar</button>
        <button onClick={submit} disabled={pending || uploading > 0} className="gold-btn rounded-md px-5 py-2 text-sm font-bold disabled:opacity-50" data-testid="button-save-vehicle">{pending ? "Guardando…" : vehicle ? "Guardar cambios" : "Agregar a la flota"}</button>
      </div>
    </div>
  );
}

function L({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={cn("block", className)}><span className="tick mb-1.5 block">{label}</span>{children}</label>;
}
function Sel({ value, onChange, options, testId }: { value: string; onChange: (v: string) => void; options: Record<string, string>; testId: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger data-testid={testId}><SelectValue /></SelectTrigger>
      <SelectContent>{Object.entries(options).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function AvailabilityPanel({ vehicle }: { vehicle: Vehicle }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const avail = useGetVehicleAvailability(vehicle.id);
  const blocks = useListVehicleBlocks(vehicle.id);
  const createBlock = useCreateVehicleBlock();
  const deleteBlock = useDeleteVehicleBlock();
  const today = format(new Date(), "yyyy-MM-dd");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [reason, setReason] = useState("");

  const refresh = () => {
    qc.invalidateQueries({ queryKey: getGetVehicleAvailabilityQueryKey(vehicle.id) });
    qc.invalidateQueries({ queryKey: getListVehicleBlocksQueryKey(vehicle.id) });
  };

  const unavailable = useMemo(() => new Set(avail.data?.unavailableDates ?? []), [avail.data]);
  const bookingDates = useMemo(() => {
    const s = new Set<string>();
    (avail.data?.unavailableRanges ?? []).filter((r) => r.source === "booking").forEach((r) => {
      for (let d = new Date(r.startDate + "T00:00:00"); format(d, "yyyy-MM-dd") <= r.endDate.slice(0, 10); d = addDays(d, 1)) s.add(format(d, "yyyy-MM-dd"));
    });
    return s;
  }, [avail.data]);
  const days = useMemo(() => Array.from({ length: 63 }, (_, i) => addDays(new Date(), i)), []);
  const lead = (days[0].getDay() + 6) % 7;

  const add = () => {
    if (end < start) { toast({ title: "Rango inválido", description: "La fecha final debe ser igual o posterior a la inicial.", variant: "destructive" }); return; }
    createBlock.mutate({ id: vehicle.id, data: { startDate: start, endDate: end, reason: reason.trim() || undefined } }, {
      onSuccess: () => { refresh(); setReason(""); toast({ title: "Fechas bloqueadas" }); },
      onError: (e) => toast({ title: "No se pudo bloquear", description: errMsg(e), variant: "destructive" }),
    });
  };

  return (
    <div className="space-y-6">
      <SheetHeader className="text-left">
        <div className="tick">Calendario · próximos 63 días</div>
        <SheetTitle className="font-display text-2xl">{vehicle.name}</SheetTitle>
      </SheetHeader>

      {avail.isLoading ? <Skeleton className="h-64 bg-muted" /> : avail.isError ? <ErrorBox onRetry={() => avail.refetch()} /> : (
        <div>
          <div className="mb-1 grid grid-cols-7 gap-1 text-center">{["L", "M", "X", "J", "V", "S", "D"].map((d) => <span key={d} className="tick !text-[9px]">{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: lead }).map((_, i) => <span key={`e${i}`} />)}
            {days.map((d) => {
              const k = format(d, "yyyy-MM-dd");
              const booked = bookingDates.has(k);
              const blocked = !booked && unavailable.has(k);
              return (
                <div key={k} title={format(d, "d MMM", { locale: es })}
                  className={cn("grid aspect-square place-items-center rounded font-mono text-[11px]",
                    booked ? "bg-gold text-primary-foreground font-bold" : blocked ? "bg-destructive/25 text-destructive line-through" : "bg-muted/60 text-muted-foreground")}>
                  {d.getDate()}
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-gold" />Reservado</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-destructive/40" />Bloqueo manual</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-muted" />Libre</span>
          </div>
        </div>
      )}

      <div className="space-y-3 rounded-lg border border-border p-4">
        <div className="font-semibold">Bloquear fechas</div>
        <div className="grid grid-cols-2 gap-2">
          <L label="Desde"><Input type="date" value={start} min={today} onChange={(e) => setStart(e.target.value)} className="font-mono" data-testid="input-block-start" /></L>
          <L label="Hasta"><Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className="font-mono" data-testid="input-block-end" /></L>
        </div>
        <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo: mantenimiento, uso personal…" data-testid="input-block-reason" />
        <button onClick={add} disabled={createBlock.isPending} className="gold-btn w-full rounded-md py-2 text-sm font-bold disabled:opacity-50" data-testid="button-add-block">{createBlock.isPending ? "Guardando…" : "Bloquear rango"}</button>
      </div>

      <div>
        <div className="tick mb-2">Bloqueos manuales</div>
        {blocks.isLoading ? <Skeleton className="h-20 bg-muted" /> : !blocks.data?.length ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Sin bloqueos. El vehículo sigue su calendario de reservas.</div>
        ) : (
          <div className="space-y-2">
            {blocks.data.map((b) => (
              <div key={b.id} className="flex items-center gap-3 rounded-lg border border-border p-3" data-testid={`row-block-${b.id}`}>
                <div className="flex-1">
                  <div className="font-mono text-sm">{fmtDate(b.startDate, "d MMM")} → {fmtDate(b.endDate, "d MMM yyyy")}</div>
                  <div className="text-xs text-muted-foreground">{b.reason || "Sin motivo"}</div>
                </div>
                <button disabled={deleteBlock.isPending} data-testid={`button-delete-block-${b.id}`}
                  onClick={() => deleteBlock.mutate({ id: vehicle.id, blockId: b.id }, { onSuccess: () => { refresh(); toast({ title: "Bloqueo eliminado" }); }, onError: (e) => toast({ title: "Error", description: errMsg(e), variant: "destructive" }) })}
                  className="grid h-8 w-8 place-items-center rounded-md border border-border text-muted-foreground hover:border-destructive/50 hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
