import { useState } from "react";
import { Plus, Trash2, Tag } from "lucide-react";
import type { PricingTier } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usd } from "@/lib/fray";

interface PricingTiersEditorProps {
  tiers: PricingTier[];
  onChange: (next: PricingTier[]) => void;
  basePriceUsd?: number;
  helperText?: string;
}

export function PricingTiersEditor({
  tiers,
  onChange,
  basePriceUsd,
  helperText,
}: PricingTiersEditorProps) {
  const [minDays, setMinDays] = useState("7");
  const [mode, setMode] = useState<PricingTier["mode"]>("discount_percent");
  const [value, setValue] = useState("10");

  const sorted = [...tiers].sort((a, b) => a.minDays - b.minDays);

  const addTier = () => {
    const d = Math.floor(Number(minDays));
    const v = Number(value);
    if (!Number.isFinite(d) || d < 1 || d > 365) return;
    if (!Number.isFinite(v) || v <= 0) return;
    if (mode === "discount_percent" && v > 95) return;

    const next = [...tiers.filter((t) => t.minDays !== d), { minDays: d, mode, value: v }].sort(
      (a, b) => a.minDays - b.minDays,
    );
    onChange(next);
    setMinDays(String(d >= 30 ? d + 15 : d >= 15 ? 30 : 15));
    setValue(mode === "discount_percent" ? String(Math.min(50, v + 5)) : value);
  };

  const removeTier = (targetMinDays: number) => {
    onChange(tiers.filter((t) => t.minDays !== targetMinDays));
  };

  return (
    <div className="space-y-3">
      {helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}

      {sorted.length > 0 ? (
        <div className="space-y-2">
          {sorted.map((tier) => {
            const effectiveDaily =
              tier.mode === "fixed_daily_usd"
                ? tier.value
                : basePriceUsd && basePriceUsd > 0
                  ? Number((basePriceUsd * (1 - tier.value / 100)).toFixed(2))
                  : null;

            return (
              <div
                key={tier.minDays}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/25 bg-gold/5 px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-gold" />
                  <span className="font-mono font-semibold text-foreground">
                    Desde {tier.minDays} {tier.minDays === 1 ? "día" : "días"}
                  </span>
                  <span className="text-muted-foreground">→</span>
                  <span className="font-semibold text-gold">
                    {tier.mode === "discount_percent"
                      ? `${tier.value}% de descuento`
                      : `${usd(tier.value)} / día`}
                  </span>
                  {effectiveDaily !== null && tier.mode === "discount_percent" && (
                    <span className="text-xs text-muted-foreground">
                      ({usd(effectiveDaily)}/día · {usd(effectiveDaily * tier.minDays)} por {tier.minDays}d)
                    </span>
                  )}
                  {effectiveDaily !== null && tier.mode === "fixed_daily_usd" && (
                    <span className="text-xs text-muted-foreground">
                      ({usd(effectiveDaily * tier.minDays)} por {tier.minDays}d)
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeTier(tier.minDays)}
                  className="rounded-md p-1 text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
                  title="Eliminar tramo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
          Sin tramos configurados aquí todavía.
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-[110px_1fr_120px_auto]">
        <Input
          type="number"
          min={1}
          max={365}
          value={minDays}
          onChange={(e) => setMinDays(e.target.value)}
          placeholder="Días (ej. 7)"
          className="font-mono"
        />
        <Select value={mode} onValueChange={(v) => setMode(v as PricingTier["mode"])}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="discount_percent">Descuento (%)</SelectItem>
            <SelectItem value="fixed_daily_usd">Tarifa diaria fija (USD)</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="number"
          min={1}
          max={mode === "discount_percent" ? 95 : 10000}
          step="any"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={mode === "discount_percent" ? "% (ej. 10)" : "USD/día"}
          className="font-mono"
        />
        <button
          type="button"
          onClick={addTier}
          className="flex items-center justify-center gap-1 rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-xs font-semibold text-gold transition hover:bg-gold/20"
        >
          <Plus className="h-3.5 w-3.5" />
          Agregar
        </button>
      </div>
    </div>
  );
}
