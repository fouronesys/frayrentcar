import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { useRequestUploadUrl } from "@workspace/api-client-react";

export const usd = (n: number | null | undefined) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n ?? 0);

export const fmtDate = (s: string, pattern = "d MMM yyyy") => {
  try {
    return format(parseISO(s), pattern, { locale: es });
  } catch {
    return s;
  }
};

export const CATEGORY_LABEL: Record<string, string> = {
  suv: "SUV", sedan: "Sedán", economico: "Económico", lujo: "Lujo", pickup: "Pickup", van: "Van",
};
export const TRANSMISSION_LABEL: Record<string, string> = { automatica: "Automática", manual: "Manual" };
export const FUEL_LABEL: Record<string, string> = { gasolina: "Gasolina", diesel: "Diésel", hibrido: "Híbrido", electrico: "Eléctrico" };

export const STATUS_META: Record<string, { label: string; cls: string; dot: string }> = {
  pending: { label: "Pendiente", cls: "text-[hsl(var(--warn))] border-[hsl(var(--warn)/0.35)] bg-[hsl(var(--warn)/0.08)]", dot: "bg-[hsl(var(--warn))]" },
  confirmed: { label: "Confirmada", cls: "text-gold border-gold/40 bg-gold/10", dot: "bg-gold" },
  active: { label: "En curso", cls: "text-ok border-ok/40 bg-ok/10", dot: "bg-ok" },
  completed: { label: "Completada", cls: "text-muted-foreground border-border bg-muted", dot: "bg-muted-foreground" },
  cancelled: { label: "Cancelada", cls: "text-destructive border-destructive/40 bg-destructive/10", dot: "bg-destructive" },
};

export function photoSrc(p?: string | null) {
  if (!p) return null;
  return p;
}

/** Presigned upload: request URL -> PUT file -> returns "/api/storage" + objectPath */
export function useFileUploader() {
  const req = useRequestUploadUrl();
  const upload = async (file: File) => {
    const { uploadURL, objectPath } = await req.mutateAsync({
      data: { name: file.name, size: file.size, contentType: file.type || "application/octet-stream" },
    });
    const safeUrl =
      window.location.protocol === "https:" && uploadURL.startsWith("http://")
        ? `https://${uploadURL.slice("http://".length)}`
        : uploadURL;
    const isSameOrigin = safeUrl.startsWith(window.location.origin) || safeUrl.startsWith("/");
    const res = await fetch(safeUrl, {
      method: "PUT",
      body: file,
      credentials: isSameOrigin ? "include" : "omit",
      headers: { "Content-Type": file.type || "application/octet-stream" },
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(detail ? `Error ${res.status}: ${detail}` : `No se pudo subir el archivo (HTTP ${res.status})`);
    }
    return `/api/storage${objectPath}`;
  };
  return { upload };
}

export function errMsg(e: unknown) {
  if (e && typeof e === "object") {
    const anyE = e as { data?: { error?: string }; message?: string };
    return anyE.data?.error || anyE.message || "Ocurrió un error";
  }
  return "Ocurrió un error";
}
