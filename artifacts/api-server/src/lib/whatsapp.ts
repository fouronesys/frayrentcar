import type { BusinessSettingsRow } from "@workspace/db";

export interface WhatsAppMessageContext {
  vehicle: string;
  startDate: string;
  endDate: string;
  days: number;
  totalUsd: number;
  customerName: string;
  customerPhone: string;
  pickupLocation: string;
  bookingCode: string;
  notes?: string;
}

export function normalizeWhatsAppDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function buildBookingWhatsAppMessage(
  settings: Pick<BusinessSettingsRow, "whatsappTemplate">,
  ctx: WhatsAppMessageContext,
): string {
  let message = settings.whatsappTemplate
    .replaceAll("{vehicle}", ctx.vehicle)
    .replaceAll("{startDate}", ctx.startDate)
    .replaceAll("{endDate}", ctx.endDate)
    .replaceAll("{days}", String(ctx.days))
    .replaceAll("{totalUsd}", ctx.totalUsd.toFixed(2).replace(/\.00$/, ""))
    .replaceAll("{customerName}", ctx.customerName)
    .replaceAll("{customerPhone}", ctx.customerPhone)
    .replaceAll("{pickupLocation}", ctx.pickupLocation)
    .replaceAll("{bookingCode}", ctx.bookingCode);

  if (ctx.notes && ctx.notes.trim().length > 0) {
    message += ` Notas adicionales: ${ctx.notes.trim()}`;
  }

  return message;
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = normalizeWhatsAppDigits(phoneNumber);
  const encoded = encodeURIComponent(message);
  if (!digits) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${digits}?text=${encoded}`;
}
