import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, MapPin, Phone, Clock, Instagram, MessageCircle, Users, Cog, Snowflake, Camera, ShieldCheck, Plane, KeyRound, X } from "lucide-react";
import { useListVehicles, useGetBusinessSettings, type Vehicle } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { usd, CATEGORY_LABEL, TRANSMISSION_LABEL, FUEL_LABEL } from "@/lib/fray";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const hero = `${import.meta.env.BASE_URL}hero-showroom.png`;

export default function Landing() {
  const vehicles = useListVehicles();
  const settings = useGetBusinessSettings();
  const s = settings.data;
  const [open, setOpen] = useState<Vehicle | null>(null);
  const all = vehicles.data ?? [];
  const avail = all.filter((v) => v.isAvailable);
  const fleet = avail.slice(0, 6);
  const fromPrice = avail.length ? Math.min(...avail.map((v) => v.pricePerDayUsd)) : null;
  const wa = s?.whatsappNumber ? `https://wa.me/${s.whatsappNumber.replace(/\D/g, "")}` : null;
  const waFor = (v: Vehicle) => wa ? `${wa}?text=${encodeURIComponent(`Hola Fray Rent Car, me interesa el ${v.name} (${usd(v.pricePerDayUsd)}/día).`)}` : null;

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-background">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-amber-400/15 bg-black/55 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-3">
            <img src={`${basePath}/logo.svg`} alt="" className="h-9 w-9" />
            <div className="font-display font-bold tracking-tight">FRAY <span className="gold-text">RENT CAR</span></div>
            <span className="ml-3 hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-2.5 py-1 text-[11px] text-emerald-300/90 md:flex">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />{vehicles.data ? `${avail.length} disponibles ahora` : "Conectando"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in" data-testid="link-sign-in" className="rounded-md px-3 py-2 text-sm font-semibold text-white/75 transition hover:text-white">Iniciar sesión</Link>
            <Link href="/sign-up" data-testid="link-sign-up" className="gold-btn rounded-md px-4 py-2 text-sm font-bold">Crear cuenta</Link>
          </div>
        </div>
      </header>

      <section className="relative flex min-h-[100dvh] flex-col justify-end overflow-hidden">
        <img src={hero} alt="SUV de lujo en el showroom de Fray Rent Car" className="kenburns absolute inset-0 h-full w-full object-cover object-[72%_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0907] via-[#0b0907]/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0907] via-transparent to-black/50" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-10 pt-32">
          <div className="max-w-2xl">
            <div className="rise flex items-center gap-3 text-[#e3c27f]"><span className="h-px w-10 bg-[#e3c27f]/70" /><span className="tick !text-[#e3c27f]">{s?.instagramHandle || "@fray_rentcar"} · República Dominicana</span></div>
            <h1 className="rise mt-6 font-display text-[3.2rem] font-extrabold leading-[0.9] tracking-tight md:text-[6.5rem]" style={{ animationDelay: "80ms" }}>
              La flota entera,<br /><span className="gold-text gold-glow">bajo tu mando.</span>
            </h1>
            <p className="rise mt-7 max-w-lg text-base leading-relaxed text-white/70 md:text-lg" style={{ animationDelay: "160ms" }}>
              {s?.tagline || "Panel privado del propietario: tarifas en dólares, calendario de cada vehículo, reservas por WhatsApp y avisos push a tus clientes."}
            </p>
            <div className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
              <Link href="/sign-in" className="gold-btn inline-flex items-center gap-2 rounded-md px-6 py-3.5 text-sm font-bold" data-testid="link-hero-sign-in">Entrar al panel <ArrowRight className="h-4 w-4" /></Link>
              <a href="#flota" className="glass inline-flex items-center rounded-md px-6 py-3.5 text-sm font-semibold text-[#f1dba3] transition hover:bg-black/70" data-testid="link-hero-fleet">Ver la flota</a>
            </div>
          </div>
          <div className="glass rise mt-16 grid grid-cols-2 overflow-hidden rounded-2xl md:grid-cols-4" style={{ animationDelay: "320ms" }}>
            {[
              ["Vehículos en línea", vehicles.data ? String(all.length) : "—"],
              ["Disponibles hoy", vehicles.data ? String(avail.length) : "—"],
              ["Tarifa desde", fromPrice ? `${usd(fromPrice)} USD/día` : "—"],
              ["Entrega VIP", "Aeropuertos RD"],
            ].map(([k, v]) => (
              <div key={k} className="border-b border-r border-amber-400/10 px-6 py-5 md:border-b-0 [&:nth-child(4)]:border-r-0" data-testid={`metric-${k}`}>
                <div className="tick !text-[9px] !text-white/50">{k}</div>
                <div className="mt-1.5 font-display text-xl font-bold md:text-2xl">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="flota" className="mx-auto max-w-7xl px-5 py-24">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="tick !text-[#e3c27f]">Vitrina en vivo</div>
            <h2 className="mt-3 font-display text-4xl font-extrabold tracking-tight md:text-6xl">Flota <span className="gold-text">disponible</span></h2>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">Cada vehículo, inspeccionado y listo. Tarifas diarias en dólares, sin letras pequeñas.</p>
        </div>
        {vehicles.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="aspect-[16/13] rounded-2xl bg-muted" />)}</div>
        ) : fleet.length === 0 ? (
          <div className="panel p-14 text-center text-muted-foreground">La vitrina se está preparando. Muy pronto verás aquí los vehículos.</div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {fleet.map((v, i) => (
              <article key={v.id} onClick={() => setOpen(v)} className="rise group cursor-pointer overflow-hidden rounded-2xl border border-amber-400/10 bg-card transition duration-500 hover:-translate-y-1 hover:border-amber-400/35" style={{ animationDelay: `${i * 70}ms` }} data-testid={`card-landing-vehicle-${v.id}`}>
                <div className="relative aspect-[16/10] overflow-hidden bg-[radial-gradient(ellipse_at_center,hsl(36_10%_14%),hsl(30_8%_5%))]">
                  {v.photos[0] ? <img src={v.photos[0]} alt={v.name} className="h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-110" />
                    : <div className="grid h-full place-items-center font-display text-4xl font-bold text-white/10">{v.brand}</div>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <span className="glass flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />Disponible</span>
                    <span className="glass rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#e3c27f]">{CATEGORY_LABEL[v.category]}</span>
                  </div>
                  {v.photos.length > 0 && <span className="glass absolute right-3 top-3 flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[10px]"><Camera className="h-3 w-3" />{v.photos.length}</span>}
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-xl font-bold">{v.name}</h3>
                      <div className="text-xs text-white/60">{v.brand} {v.model} · {v.year}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-2xl font-semibold gold-text gold-glow">{usd(v.pricePerDayUsd)}</div>
                      <div className="tick !text-[9px]">USD / día</div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 p-4">
                  <Chip icon={Cog}>{TRANSMISSION_LABEL[v.transmission]}</Chip>
                  <Chip icon={Users}>{v.seats} pasajeros</Chip>
                  {v.hasAc && <Chip icon={Snowflake}>A/C</Chip>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-amber-400/10 bg-[linear-gradient(180deg,hsl(30_8%_6%),hsl(30_8%_4%))]">
        <div className="mx-auto max-w-7xl px-5 py-20">
          <div className="tick !text-[#e3c27f]">Experiencia Fray Rent Car</div>
          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0">
            {[
              [Plane, "Entrega en aeropuertos", "SDQ, PUJ, STI y LRM. Tu vehículo te espera en la terminal, sin filas ni mostradores."],
              [ShieldCheck, "Flota impecable", "Inspección y detallado antes de cada entrega. Lo que ves en la foto es lo que conduces."],
              [KeyRound, "Trato directo", "Reservas coordinadas por WhatsApp con el propietario. Respuesta rápida, entrega puntual."],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof Plane;
              return (
                <div key={t as string} className="md:border-l md:border-amber-400/10 md:px-10 md:first:border-l-0 md:first:pl-0">
                  <div className="font-mono text-xs text-[#e3c27f]/70">0{i + 1}</div>
                  <I className="mt-4 h-6 w-6 text-[#e3c27f]" />
                  <h3 className="mt-4 font-display text-2xl font-bold">{t as string}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{d as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="relative overflow-hidden">
        <img src={hero} alt="" className="absolute inset-0 h-full w-full object-cover opacity-15" />
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background/90 to-background" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-[1.2fr_1fr]">
          <div>
            <div className="tick">Contacto</div>
            <h2 className="mt-3 font-display text-4xl font-extrabold tracking-tight md:text-5xl">{s?.businessName || "Fray Rent Car"}</h2>
            <p className="mt-4 max-w-md text-sm text-muted-foreground">Reservas coordinadas directamente por WhatsApp. Respuesta rápida, entrega puntual.</p>
            {wa && <a href={wa} target="_blank" rel="noreferrer" className="gold-btn mt-7 inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-bold" data-testid="link-footer-whatsapp"><MessageCircle className="h-4 w-4" />Escribir por WhatsApp</a>}
          </div>
          {settings.isLoading ? <Skeleton className="h-48 bg-muted" /> : (
            <ul className="glass space-y-4 rounded-2xl p-6 text-sm">
              {s?.whatsappNumber && <li className="flex items-center gap-3"><MessageCircle className="h-4 w-4 text-gold" /><a href={wa ?? "#"} target="_blank" rel="noreferrer" className="hover:text-gold">{s.whatsappNumber}</a></li>}
              {s?.phoneNumber && <li className="flex items-center gap-3"><Phone className="h-4 w-4 text-gold" />{s.phoneNumber}</li>}
              {s?.instagramHandle && <li className="flex items-center gap-3"><Instagram className="h-4 w-4 text-gold" /><a href={s.instagramUrl || "#"} target="_blank" rel="noreferrer" className="hover:text-gold">{s.instagramHandle}</a></li>}
              {s?.address && <li className="flex items-center gap-3"><MapPin className="h-4 w-4 text-gold" />{s.address}</li>}
              {s?.businessHours && <li className="flex items-center gap-3"><Clock className="h-4 w-4 text-gold" />{s.businessHours}</li>}
            </ul>
          )}
        </div>
        <div className="relative border-t border-amber-400/10 py-6 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} Fray Rent Car · Santo Domingo</div>
      </footer>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-3xl overflow-hidden border-amber-400/20 bg-[#100e0b]/95 p-0 backdrop-blur-xl [&>button]:hidden">
          {open && (
            <div>
              <div className="relative aspect-[16/9] bg-muted">
                {open.photos[0] && <img src={open.photos[0]} alt={open.name} className="h-full w-full object-cover" />}
                <div className="absolute inset-0 bg-gradient-to-t from-[#100e0b] to-transparent" />
                <button onClick={() => setOpen(null)} className="glass absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full" data-testid="button-close-vehicle"><X className="h-4 w-4" /></button>
              </div>
              <div className="space-y-5 p-6">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div className="tick !text-[#e3c27f]">{CATEGORY_LABEL[open.category]}</div>
                    <DialogTitle className="mt-1 font-display text-3xl font-bold">{open.name}</DialogTitle>
                    <div className="text-sm text-muted-foreground">{open.brand} {open.model} · {open.year}</div>
                  </div>
                  <div className="text-right"><div className="font-mono text-3xl gold-text">{usd(open.pricePerDayUsd)}</div><div className="tick !text-[9px]">USD / día</div></div>
                </div>
                {open.description && <p className="text-sm leading-relaxed text-white/70">{open.description}</p>}
                <div className="flex flex-wrap gap-2">
                  <Chip icon={Cog}>{TRANSMISSION_LABEL[open.transmission]}</Chip>
                  <Chip icon={Users}>{open.seats} pasajeros</Chip>
                  <Chip icon={Cog}>{FUEL_LABEL[open.fuelType]}</Chip>
                  {open.hasAc && <Chip icon={Snowflake}>A/C</Chip>}
                  {open.features.map((f) => <span key={f} className="rounded-full border border-amber-400/15 px-3 py-1 text-xs text-white/70">{f}</span>)}
                </div>
                {waFor(open) && <a href={waFor(open) ?? "#"} target="_blank" rel="noreferrer" className="gold-btn flex items-center justify-center gap-2 rounded-md py-3 text-sm font-bold" data-testid="link-vehicle-whatsapp"><MessageCircle className="h-4 w-4" />Consultar por WhatsApp</a>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Chip({ icon: Icon, children }: { icon: typeof Cog; children: React.ReactNode }) {
  return <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-white/75"><Icon className="h-3.5 w-3.5 text-[#e3c27f]/80" />{children}</span>;
}
