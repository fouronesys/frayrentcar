import { useEffect, useRef, useState } from "react";
import { Plus, X, Upload, Save } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetBusinessSettings, useUpdateBusinessSettings, getGetBusinessSettingsQueryKey, type BusinessSettingsUpdate } from "@workspace/api-client-react";
import { Shell, ErrorBox } from "@/components/shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useFileUploader, errMsg } from "@/lib/fray";
import { PricingTiersEditor } from "@/components/pricing-tiers-editor";

type Form = Required<Omit<BusinessSettingsUpdate, "logoUrl">> & { logoUrl: string | null };

export default function Settings() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data, isLoading, isError, refetch } = useGetBusinessSettings();
  const update = useUpdateBusinessSettings();
  const { upload } = useFileUploader();
  const [form, setForm] = useState<Form | null>(null);
  const [newLoc, setNewLoc] = useState("");
  const [uploading, setUploading] = useState(false);
  const initRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (data && !initRef.current) {
      initRef.current = true;
      setForm({
        businessName: data.businessName, tagline: data.tagline, whatsappNumber: data.whatsappNumber, phoneNumber: data.phoneNumber,
        instagramHandle: data.instagramHandle, instagramUrl: data.instagramUrl, address: data.address, businessHours: data.businessHours,
        pickupLocations: data.pickupLocations, whatsappTemplate: data.whatsappTemplate, logoUrl: data.logoUrl ?? null,
        minRentalDays: data.minRentalDays ?? 4,
        defaultPricingTiers: data.defaultPricingTiers ?? [],
      });
    }
  }, [data]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const save = () => {
    if (!form) return;
    update.mutate({ data: form }, {
      onSuccess: (s) => { qc.setQueryData(getGetBusinessSettingsQueryKey(), s); toast({ title: "Ajustes guardados" }); },
      onError: (e) => toast({ title: "No se pudo guardar", description: errMsg(e), variant: "destructive" }),
    });
  };

  const onLogo = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try { set("logoUrl", await upload(file)); toast({ title: "Logo subido", description: "Guarda para aplicarlo." }); }
    catch (e) { toast({ title: "Error al subir", description: errMsg(e), variant: "destructive" }); }
    finally { setUploading(false); }
  };

  return (
    <Shell title="Ajustes del negocio" kicker="Marca y contacto"
      actions={<button onClick={save} disabled={!form || update.isPending} data-testid="button-save-settings" className="gold-btn flex items-center gap-2 rounded-md px-4 py-2 text-sm font-bold disabled:opacity-50"><Save className="h-4 w-4" />{update.isPending ? "Guardando…" : "Guardar"}</button>}>
      {isError ? <ErrorBox onRetry={() => refetch()} /> : isLoading || !form ? (
        <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 bg-muted" />)}</div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
          <div className="panel panel-hair h-fit p-5">
            <div className="tick">Logo oficial</div>
            <div className="mt-4 grid aspect-square place-items-center rounded-xl border border-dashed border-gold/30 bg-background">
              {form.logoUrl ? <img src={form.logoUrl} alt="Logo" className="h-3/4 w-3/4 object-contain" data-testid="img-logo" /> : <span className="text-sm text-muted-foreground">Sin logo</span>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onLogo(e.target.files?.[0])} />
            <div className="mt-3 flex gap-2">
              <button onClick={() => fileRef.current?.click()} disabled={uploading} data-testid="button-upload-logo" className="flex flex-1 items-center justify-center gap-2 rounded-md border border-gold/40 px-3 py-2 text-sm font-semibold text-gold hover:bg-gold/10 disabled:opacity-50">
                <Upload className="h-4 w-4" />{uploading ? "Subiendo…" : "Subir logo"}
              </button>
              {form.logoUrl && <button onClick={() => set("logoUrl", null)} className="rounded-md border border-border px-3 text-sm text-muted-foreground hover:text-destructive" data-testid="button-remove-logo">Quitar</button>}
            </div>
          </div>

          <div className="space-y-6">
            <Section title="Identidad">
              <F label="Nombre del negocio"><Input value={form.businessName} onChange={(e) => set("businessName", e.target.value)} data-testid="input-business-name" /></F>
              <F label="Eslogan"><Input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} data-testid="input-tagline" /></F>
            </Section>
            <Section title="Contacto">
              <F label="WhatsApp"><Input value={form.whatsappNumber} onChange={(e) => set("whatsappNumber", e.target.value)} placeholder="+1 809 555 0142" className="font-mono" data-testid="input-whatsapp" /></F>
              <F label="Teléfono"><Input value={form.phoneNumber} onChange={(e) => set("phoneNumber", e.target.value)} className="font-mono" data-testid="input-phone" /></F>
              <F label="Usuario de Instagram"><Input value={form.instagramHandle} onChange={(e) => set("instagramHandle", e.target.value)} placeholder="@fray_rentcar" data-testid="input-ig-handle" /></F>
              <F label="Enlace de Instagram"><Input value={form.instagramUrl} onChange={(e) => set("instagramUrl", e.target.value)} data-testid="input-ig-url" /></F>
              <F label="Dirección"><Input value={form.address} onChange={(e) => set("address", e.target.value)} data-testid="input-address" /></F>
              <F label="Horario"><Input value={form.businessHours} onChange={(e) => set("businessHours", e.target.value)} placeholder="Lun a Sáb, 8:00 a.m. – 7:00 p.m." data-testid="input-hours" /></F>
            </Section>
            <section className="panel panel-hair p-5">
              <h2 className="font-display text-lg font-bold">Lugares de entrega</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {form.pickupLocations.map((l, i) => (
                  <span key={`${l}-${i}`} className="flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/5 py-1 pl-3 pr-1.5 text-sm">
                    {l}
                    <button onClick={() => set("pickupLocations", form.pickupLocations.filter((_, j) => j !== i))} className="rounded-full p-0.5 text-muted-foreground hover:bg-destructive/20 hover:text-destructive" data-testid={`button-remove-location-${i}`}><X className="h-3 w-3" /></button>
                  </span>
                ))}
                {form.pickupLocations.length === 0 && <span className="text-sm text-muted-foreground">Agrega al menos un punto de entrega.</span>}
              </div>
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = newLoc.trim(); if (v) { set("pickupLocations", [...form.pickupLocations, v]); setNewLoc(""); } }}>
                <Input value={newLoc} onChange={(e) => setNewLoc(e.target.value)} placeholder="Aeropuerto Las Américas (SDQ)" data-testid="input-new-location" />
                <button type="submit" className="flex items-center gap-1 rounded-md border border-border px-3 text-sm hover:border-gold/50" data-testid="button-add-location"><Plus className="h-4 w-4" />Agregar</button>
              </form>
            </section>
            <section className="panel panel-hair p-5">
              <h2 className="font-display text-lg font-bold">Reglas de reserva y descuentos globales</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Aplica a toda la flota. Si un vehículo tiene sus propios tramos en Flota, esos prevalecen sobre las reglas globales.
              </p>
              <div className="mt-4 max-w-xs">
                <F label="Mínimo de días por reserva">
                  <Input
                    type="number"
                    min={1}
                    max={90}
                    value={form.minRentalDays}
                    onChange={(e) => set("minRentalDays", Math.max(1, Number(e.target.value) || 1))}
                    className="font-mono"
                    data-testid="input-min-rental-days"
                  />
                </F>
              </div>
              <div className="mt-5">
                <div className="tick mb-2">Descuentos / tarifas globales por duración</div>
                <PricingTiersEditor
                  tiers={form.defaultPricingTiers}
                  onChange={(next) => set("defaultPricingTiers", next)}
                  helperText="Ejemplo: desde 7 días → 10% de descuento, desde 15 días → 15% de descuento."
                />
              </div>
            </section>
            <section className="panel panel-hair p-5">
              <h2 className="font-display text-lg font-bold">Plantilla de WhatsApp</h2>
              <p className="mt-1 text-xs text-muted-foreground">Mensaje que el cliente envía al reservar. Usa variables como {"{codigo}"}, {"{vehiculo}"}, {"{fechas}"} según las admita el servidor.</p>
              <Textarea rows={6} value={form.whatsappTemplate} onChange={(e) => set("whatsappTemplate", e.target.value)} className="mt-3 font-mono text-sm" data-testid="input-wa-template" />
            </section>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="panel panel-hair p-5"><h2 className="font-display text-lg font-bold">{title}</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{children}</div></section>;
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="tick mb-1.5 block">{label}</span>{children}</label>;
}
