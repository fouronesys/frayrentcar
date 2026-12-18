import { Link } from "wouter";
import { ArrowRight, MapPin, Phone, Clock, Instagram, MessageCircle, Users, Fuel, Cog } from "lucide-react";
import { useListVehicles, useGetBusinessSettings } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { usd, CATEGORY_LABEL, TRANSMISSION_LABEL, FUEL_LABEL } from "@/lib/fray";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Landing() {
  const vehicles = useListVehicles();
  const settings = useGetBusinessSettings();
  const s = settings.data;
  const fleet = (vehicles.data ?? []).filter((v) => v.isAvailable).slice(0, 6);
  const fromPrice = fleet.length ? Math.min(...fleet.map((v) => v.pricePerDayUsd)) : null;

  return (
    <div className="min-h-[100dvh] overflow-x-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <img src={`${basePath}/logo.svg`} alt="" className="h-10 w-10" />
          <div className="font-display font-bold tracking-tight">FRAY <span className="gold-text">RENT CAR</span></div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/sign-in" data-testid="link-sign-in" className="rounded-md px-3 py-2 text-sm font-semibold text-foreground/80 hover:text-foreground">Iniciar sesión</Link>
          <Link href="/sign-up" data-testid="link-sign-up" className="gold-btn rounded-md px-4 py-2 text-sm font-semibold">Crear cuenta</Link>
        </div>
      </header>

      <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-12 md:pt-20">
        <div className="pointer-events-none absolute -top-20 right-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,hsl(40_56%_62%/0.16),transparent_65%)]" />
        <div className="tick rise">{s?.instagramHandle || "@fray_rentcar"} · República Dominicana</div>
        <h1 className="rise mt-4 max-w-4xl font-display text-5xl font-extrabold leading-[0.95] tracking-tight md:text-7xl" style={{ animationDelay: "80ms" }}>
          La flota entera,<br /><span className="gold-text">bajo tu mando.</span>
        </h1>
        <p className="rise mt-6 max-w-xl text-base text-muted-foreground md:text-lg" style={{ animationDelay: "160ms" }}>
          {s?.tagline || "Panel privado del propietario: tarifas en dólares, calendario de cada vehículo, reservas por WhatsApp y avisos push a tus clientes."}
        </p>
        <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
          <Link href="/sign-in" className="gold-btn inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-bold" data-testid="link-hero-sign-in">
            Entrar al panel <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/sign-up" className="inline-flex items-center rounded-md border border-gold/40 px-5 py-3 text-sm font-semibold text-gold-soft hover:bg-gold/10" data-testid="link-hero-sign-up">
            Crear cuenta
          </Link>
        </div>
        <div className="mt-12 grid max-w-2xl grid-cols-3 border-y border-border">
          {[
            ["Vehículos en línea", vehicles.data ? String(vehicles.data.length) : "—"],
            ["Disponibles hoy", vehicles.data ? String(vehicles.data.filter((v) => v.isAvailable).length) : "—"],
            ["Desde / día", fromPrice ? usd(fromPrice) : "—"],
          ].map(([k, v]) => (
            <div key={k} className="border-r border-border px-4 py-4 last:border-r-0">
              <div className="font-mono text-2xl font-semibold">{v}</div>
              <div className="tick mt-1 !text-[9px]">{k}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <div className="tick">Vitrina en vivo</div>
            <h2 className="font-display text-3xl font-bold">Flota disponible</h2>
          </div>
        </div>
        {vehicles.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-72 bg-muted" />)}</div>
        ) : fleet.length === 0 ? (
          <div className="panel p-10 text-center text-muted-foreground">La vitrina se está preparando. Muy pronto verás aquí los vehículos.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fleet.map((v, i) => (
              <article key={v.id} className="panel rise group overflow-hidden" style={{ animationDelay: `${i * 60}ms` }} data-testid={`card-landing-vehicle-${v.id}`}>
                <div className="relative aspect-[16/10] overflow-hidden bg-[radial-gradient(ellipse_at_center,hsl(36_10%_14%),hsl(30_8%_6%))]">
                  {v.photos[0] ? (
                    <img src={v.photos[0]} alt={v.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="grid h-full place-items-center font-display text-3xl font-bold text-muted-foreground/30">{v.brand}</div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full border border-gold/40 bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-gold">{CATEGORY_LABEL[v.category]}</span>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold">{v.name}</h3>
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
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-border bg-sidebar">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 md:grid-cols-[1.2fr_1fr]">
          <div>
            <div className="tick">Contacto</div>
            <h2 className="mt-2 font-display text-3xl font-bold">{s?.businessName || "Fray Rent Car"}</h2>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">Reservas coordinadas directamente por WhatsApp. Respuesta rápida, entrega puntual.</p>
          </div>
          {settings.isLoading ? <Skeleton className="h-40 bg-muted" /> : (
            <ul className="space-y-3 text-sm">
              {s?.whatsappNumber && <li className="flex items-center gap-3"><MessageCircle className="h-4 w-4 text-gold" /><a href={`https://wa.me/${s.whatsappNumber.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="hover:text-gold">{s.whatsappNumber}</a></li>}
              {s?.phoneNumber && <li className="flex items-center gap-3"><Phone className="h-4 w-4 text-gold" />{s.phoneNumber}</li>}
              {s?.instagramHandle && <li className="flex items-center gap-3"><Instagram className="h-4 w-4 text-gold" /><a href={s.instagramUrl || "#"} target="_blank" rel="noreferrer" className="hover:text-gold">{s.instagramHandle}</a></li>}
              {s?.address && <li className="flex items-center gap-3"><MapPin className="h-4 w-4 text-gold" />{s.address}</li>}
              {s?.businessHours && <li className="flex items-center gap-3"><Clock className="h-4 w-4 text-gold" />{s.businessHours}</li>}
            </ul>
          )}
        </div>
        <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} Fray Rent Car · Santo Domingo</div>
      </section>
    </div>
  );
}
