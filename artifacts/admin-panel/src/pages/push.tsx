import { useState } from "react";
import { Send, Smartphone, Megaphone, Tag, BellRing } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useListPushHistory, useSendPushBroadcast, getListPushHistoryQueryKey, type PushBroadcastInputType } from "@workspace/api-client-react";
import { Shell, ErrorBox } from "@/components/shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { fmtDate, errMsg } from "@/lib/fray";

const TYPE_LABEL: Record<string, string> = { promo: "Promoción", announcement: "Anuncio", booking_update: "Reserva" };

export default function Push() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data, isLoading, isError, refetch } = useListPushHistory();
  const send = useSendPushBroadcast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<PushBroadcastInputType>("promo");
  const valid = title.trim().length >= 2 && body.trim().length >= 2;

  const submit = () => {
    send.mutate({ data: { title: title.trim(), body: body.trim(), type } }, {
      onSuccess: (r) => {
        qc.invalidateQueries({ queryKey: getListPushHistoryQueryKey() });
        toast({ title: "Notificación enviada", description: `${r.successCount} de ${r.recipientCount} dispositivos la recibieron.` });
        setTitle(""); setBody("");
      },
      onError: (e) => toast({ title: "No se pudo enviar", description: errMsg(e), variant: "destructive" }),
    });
  };

  return (
    <Shell title="Centro de notificaciones" kicker="Expo Push">
      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <div className="space-y-4">
          <div className="panel panel-hair relative overflow-hidden p-5">
            <div className="tick flex items-center gap-2"><Smartphone className="h-3 w-3" />Suscritos a promociones</div>
            {isLoading ? <Skeleton className="mt-3 h-10 w-24 bg-muted" /> : <div className="mt-2 font-mono text-5xl font-semibold gold-text" data-testid="text-active-devices">{data?.activeDevicesCount ?? 0}</div>}
            <p className="mt-1 text-xs text-muted-foreground">Teléfonos con la app instalada y avisos permitidos.</p>
          </div>

          <div className="panel panel-hair space-y-4 p-5">
            <h2 className="font-display text-lg font-bold">Redactar aviso</h2>
            <div className="grid grid-cols-2 gap-2">
              {(["promo", "announcement"] as const).map((t) => (
                <button key={t} onClick={() => setType(t)} data-testid={`button-type-${t}`}
                  className={cn("flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition", type === t ? "border-gold bg-gold/10 text-gold" : "border-border text-muted-foreground hover:text-foreground")}>
                  {t === "promo" ? <Tag className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}{TYPE_LABEL[t]}
                </button>
              ))}
            </div>
            <div>
              <div className="mb-1 flex justify-between"><label className="tick">Título</label><span className="font-mono text-[10px] text-muted-foreground">{title.length}/100</span></div>
              <Input value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} placeholder="Fin de semana largo: 15% en SUVs" className="bg-background" data-testid="input-push-title" />
            </div>
            <div>
              <div className="mb-1 flex justify-between"><label className="tick">Mensaje</label><span className="font-mono text-[10px] text-muted-foreground">{body.length}/300</span></div>
              <Textarea value={body} maxLength={300} rows={4} onChange={(e) => setBody(e.target.value)} placeholder="Reserva antes del jueves y recoge tu Tucson en Punta Cana sin cargo extra." className="bg-background" data-testid="input-push-body" />
            </div>

            <div className="rounded-xl border border-border bg-background/60 p-3">
              <div className="tick mb-2 !text-[9px]">Vista previa</div>
              <div className="flex gap-3 rounded-lg bg-muted/80 p-3">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-black ring-1 ring-gold/40"><BellRing className="h-4 w-4 text-gold" /></div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">FRAY RENT CAR · ahora</div>
                  <div className="truncate text-sm font-semibold">{title || "Título del aviso"}</div>
                  <div className="line-clamp-2 text-xs text-muted-foreground">{body || "El mensaje aparecerá aquí."}</div>
                </div>
              </div>
            </div>

            <button disabled={!valid || send.isPending} onClick={submit} data-testid="button-send-push"
              className="gold-btn flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold disabled:opacity-40">
              <Send className="h-4 w-4" />{send.isPending ? "Enviando…" : `Enviar a ${data?.activeDevicesCount ?? 0} dispositivos`}
            </button>
          </div>
        </div>

        <div className="panel panel-hair overflow-hidden">
          <div className="border-b border-border px-5 py-4"><h2 className="font-display text-lg font-bold">Historial de envíos</h2></div>
          {isError ? <div className="p-5"><ErrorBox onRetry={() => refetch()} /></div> : isLoading ? (
            <div className="space-y-2 p-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 bg-muted" />)}</div>
          ) : !data?.notifications.length ? (
            <div className="p-14 text-center text-sm text-muted-foreground">Todavía no has enviado avisos. El primero suele ser una promo de bienvenida.</div>
          ) : (
            <div className="divide-y divide-border">
              {data.notifications.map((n) => {
                const rate = n.recipientCount ? Math.round((n.successCount / n.recipientCount) * 1000) / 10 : 0;
                return (
                  <div key={n.id} className="px-5 py-4" data-testid={`row-push-${n.id}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", n.type === "promo" ? "border-gold/40 text-gold" : n.type === "announcement" ? "border-[hsl(var(--chart-4))]/40 text-[hsl(var(--chart-4))]" : "border-border text-muted-foreground")}>{TYPE_LABEL[n.type]}</span>
                          <span className="text-xs text-muted-foreground">{fmtDate(n.createdAt, "d MMM yyyy, HH:mm")}</span>
                        </div>
                        <div className="mt-1.5 font-semibold">{n.title}</div>
                        <div className="text-sm text-muted-foreground">{n.body}</div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-mono text-sm">{n.successCount}/{n.recipientCount}</div>
                        {n.failureCount > 0 && <div className="font-mono text-[11px] text-destructive">{n.failureCount} fallidos</div>}
                      </div>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted"><div className="h-full bg-gold" style={{ width: `${rate}%` }} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
