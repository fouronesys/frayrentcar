import crypto from "crypto";
import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  db,
  bookingsTable,
  vehiclesTable,
  type BookingRow,
  type VehicleRow,
  type BusinessSettingsRow,
} from "@workspace/db";
import {
  CreateBookingBody,
  CreateAdminBookingBody,
  LookupBookingsBody,
  LookupBookingsResponse,
  ListAdminBookingsQueryParams,
  ListAdminBookingsResponse,
  UpdateBookingStatusParams,
  UpdateBookingStatusBody,
  UpdateBookingStatusResponse,
} from "@workspace/api-zod";
import { requireAdminAuth } from "../middlewares/auth";
import { hasDateConflict } from "../lib/availability";
import { calculateRentalDays, isValidDateString } from "../lib/dates";
import { calculateRentalQuote } from "../lib/pricing";
import { getOrCreateBusinessSettings } from "../lib/settings";
import {
  buildBookingWhatsAppMessage,
  buildWhatsAppUrl,
  normalizeWhatsAppDigits,
} from "../lib/whatsapp";
import { dispatchExpoPush } from "../lib/expoPush";
import { isLookupBlocked, recordLookupFailure } from "../lib/lookupGuard";

const router: IRouter = Router();

function generateBookingCode(): string {
  const num = crypto.randomInt(1000, 9999);
  const letters = crypto.randomBytes(2).toString("hex").toUpperCase().slice(0, 2);
  return `FRAY-${num}${letters}`;
}

export function formatBookingWithVehicle(
  booking: BookingRow,
  vehicle: Pick<VehicleRow, "name" | "photos"> | undefined,
  settings: BusinessSettingsRow,
  whatsappTarget: "admin" | "customer" = "admin",
) {
  const vehicleName = vehicle?.name ?? `Vehículo #${booking.vehicleId}`;
  const vehiclePhoto = vehicle?.photos?.[0] ?? null;

  const message =
    whatsappTarget === "admin"
      ? buildBookingWhatsAppMessage(settings, {
          vehicle: vehicleName,
          startDate: booking.startDate,
          endDate: booking.endDate,
          days: booking.totalDays,
          totalUsd: booking.totalUsd,
          customerName: booking.customerName,
          customerPhone: booking.customerPhone,
          pickupLocation: booking.pickupLocation,
          bookingCode: booking.bookingCode,
          notes: booking.notes,
        })
      : `Hola ${booking.customerName}, te escribimos de ${settings.businessName} sobre tu reserva ${booking.bookingCode} (${vehicleName}, del ${booking.startDate} al ${booking.endDate}).`;

  const phone =
    whatsappTarget === "admin"
      ? settings.whatsappNumber
      : booking.customerPhone;

  return {
    ...booking,
    vehicleName,
    vehiclePhoto,
    whatsappUrl: buildWhatsAppUrl(phone, message),
  };
}

const STATUS_NOTIFICATION_COPY: Record<
  string,
  { title: string; body: (vehicle: string, code: string) => string }
> = {
  confirmed: {
    title: "Reserva confirmada",
    body: (vehicle, code) =>
      `Tu reserva ${code} de ${vehicle} en Fray Rent Car fue confirmada.`,
  },
  active: {
    title: "Alquiler en curso",
    body: (vehicle, code) =>
      `Tu alquiler ${code} (${vehicle}) está activo. ¡Buen viaje con Fray Rent Car!`,
  },
  completed: {
    title: "Alquiler completado",
    body: (vehicle, code) =>
      `Gracias por elegir Fray Rent Car. Tu alquiler ${code} (${vehicle}) ha finalizado.`,
  },
  cancelled: {
    title: "Reserva cancelada",
    body: (vehicle, code) =>
      `Tu solicitud ${code} (${vehicle}) fue cancelada. Escríbenos por WhatsApp si necesitas reprogramar.`,
  },
};

router.post("/bookings", async (req, res): Promise<void> => {
  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid booking payload");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  if (!isValidDateString(data.startDate) || !isValidDateString(data.endDate)) {
    res
      .status(400)
      .json({ error: "Las fechas deben tener formato YYYY-MM-DD válido" });
    return;
  }
  if (data.endDate < data.startDate) {
    res.status(400).json({
      error: "La fecha de devolución no puede ser anterior a la de entrega",
    });
    return;
  }

  const [vehicle] = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.id, data.vehicleId));

  if (!vehicle) {
    res.status(404).json({ error: "Vehículo no encontrado" });
    return;
  }

  const settings = await getOrCreateBusinessSettings();
  const minRentalDays = settings.minRentalDays ?? 4;
  const totalDays = calculateRentalDays(data.startDate, data.endDate);
  if (totalDays < minRentalDays) {
    res.status(400).json({
      error: `La reserva mínima es de ${minRentalDays} días. Por favor selecciona al menos ${minRentalDays} días.`,
    });
    return;
  }

  const quote = calculateRentalQuote(
    vehicle.pricePerDayUsd,
    totalDays,
    vehicle.pricingTiers,
    settings.defaultPricingTiers,
  );
  const bookingCode = generateBookingCode();

  const [created] = await db
    .insert(bookingsTable)
    .values({
      bookingCode,
      vehicleId: vehicle.id,
      customerName: data.customerName.trim(),
      customerPhone: data.customerPhone.trim(),
      customerEmail: data.customerEmail?.trim() || null,
      startDate: data.startDate,
      endDate: data.endDate,
      totalDays,
      pricePerDayUsd: quote.effectiveDailyUsd,
      totalUsd: quote.totalUsd,
      pickupLocation: data.pickupLocation.trim(),
      notes: data.notes?.trim() ?? "",
      status: "pending",
      adminNotes: "",
      pushToken: data.pushToken?.trim() || null,
    })
    .returning();

  const whatsappMessage = buildBookingWhatsAppMessage(settings, {
    vehicle: vehicle.name,
    startDate: created.startDate,
    endDate: created.endDate,
    days: created.totalDays,
    totalUsd: created.totalUsd,
    customerName: created.customerName,
    customerPhone: created.customerPhone,
    pickupLocation: created.pickupLocation,
    bookingCode: created.bookingCode,
    notes: created.notes,
  });
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    whatsappMessage,
  );

  const formatted = formatBookingWithVehicle(
    created,
    vehicle,
    settings,
    "admin",
  );

  res.status(201).json({
    booking: toPublicBooking(formatted),
    whatsappUrl,
    whatsappMessage,
  });
});

// Lo que ve el cliente nunca incluye notas internas ni el token del dispositivo.
function toPublicBooking<T extends { adminNotes: string; pushToken: string | null }>(booking: T): T {
  return { ...booking, adminNotes: "", pushToken: null };
}

function samePhone(a: string, b: string): boolean {
  const x = normalizeWhatsAppDigits(a);
  const y = normalizeWhatsAppDigits(b);
  if (x.length < 7 || y.length < 7) return false;
  // Tolera el código de país, pero no coincidencias con pocos dígitos.
  return x === y || (Math.min(x.length, y.length) >= 9 && (x.endsWith(y) || y.endsWith(x)));
}

router.post("/bookings/lookup", async (req, res): Promise<void> => {
  const parsed = LookupBookingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Indica el teléfono y el código de la reserva." });
    return;
  }
  const ip = req.ip ?? "unknown";
  if (isLookupBlocked(ip)) {
    res.status(429).json({ error: "Demasiados intentos. Espera 15 minutos y prueba de nuevo." });
    return;
  }

  const [allBookings, vehicles, settings] = await Promise.all([
    db.select().from(bookingsTable).orderBy(desc(bookingsTable.createdAt)),
    db.select().from(vehiclesTable),
    getOrCreateBusinessSettings(),
  ]);

  const matched = new Set<BookingRow>();
  for (const { code, phone } of parsed.data.bookings) {
    const cleanCode = code.trim().toUpperCase();
    const hit = allBookings.find(
      (row) => row.bookingCode.toUpperCase() === cleanCode && samePhone(row.customerPhone, phone),
    );
    if (hit) matched.add(hit);
    else recordLookupFailure(ip, `${cleanCode}|${normalizeWhatsAppDigits(phone)}`);
  }

  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const formatted = allBookings
    .filter((row) => matched.has(row))
    .map((row) =>
      toPublicBooking(formatBookingWithVehicle(row, vehicleMap.get(row.vehicleId), settings, "admin")),
    );

  res.json(LookupBookingsResponse.parse(formatted));
});

router.get(
  "/admin/bookings",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const queryParsed = ListAdminBookingsQueryParams.safeParse(req.query);
    if (!queryParsed.success) {
      res.status(400).json({ error: queryParsed.error.message });
      return;
    }

    const { status, vehicleId } = queryParsed.data;
    const [bookings, vehicles, settings] = await Promise.all([
      db.select().from(bookingsTable).orderBy(desc(bookingsTable.createdAt)),
      db.select().from(vehiclesTable),
      getOrCreateBusinessSettings(),
    ]);

    const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));

    const filtered = bookings.filter((b) => {
      if (status && status !== "all" && b.status !== status) return false;
      if (vehicleId !== undefined && b.vehicleId !== vehicleId) return false;
      return true;
    });

    const formatted = filtered.map((b) =>
      formatBookingWithVehicle(
        b,
        vehicleMap.get(b.vehicleId),
        settings,
        "customer",
      ),
    );

    res.json(ListAdminBookingsResponse.parse(formatted));
  },
);

router.post(
  "/admin/bookings",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const parsed = CreateAdminBookingBody.safeParse(req.body);
    if (!parsed.success) {
      req.log.warn(
        { errors: parsed.error.message },
        "Invalid admin booking payload",
      );
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const data = parsed.data;
    if (!isValidDateString(data.startDate) || !isValidDateString(data.endDate)) {
      res
        .status(400)
        .json({ error: "Las fechas deben tener formato YYYY-MM-DD válido" });
      return;
    }
    if (data.endDate < data.startDate) {
      res.status(400).json({
        error: "La fecha de devolución no puede ser anterior a la de entrega",
      });
      return;
    }

    const [vehicle] = await db
      .select()
      .from(vehiclesTable)
      .where(eq(vehiclesTable.id, data.vehicleId));

    if (!vehicle) {
      res.status(404).json({ error: "Vehículo no encontrado" });
      return;
    }

    const status = data.status ?? "confirmed";
    if (status === "confirmed" || status === "active") {
      const conflict = await hasDateConflict(
        vehicle.id,
        data.startDate,
        data.endDate,
      );
      if (conflict) {
        res.status(409).json({
          error:
            "Este vehículo ya tiene una reserva confirmada o bloqueo manual en esas fechas. Elige otro vehículo o rango.",
        });
        return;
      }
    }

    const settings = await getOrCreateBusinessSettings();
    const totalDays = calculateRentalDays(data.startDate, data.endDate);
    const quote = calculateRentalQuote(
      vehicle.pricePerDayUsd,
      totalDays,
      vehicle.pricingTiers,
      settings.defaultPricingTiers,
    );

    const hasCustomTotal =
      typeof data.customTotalUsd === "number" &&
      Number.isFinite(data.customTotalUsd) &&
      data.customTotalUsd > 0;
    const totalUsd = hasCustomTotal
      ? Number(data.customTotalUsd!.toFixed(2))
      : quote.totalUsd;
    const pricePerDayUsd = hasCustomTotal
      ? Number((totalUsd / Math.max(1, totalDays)).toFixed(2))
      : quote.effectiveDailyUsd;

    const bookingCode = generateBookingCode();

    const [created] = await db
      .insert(bookingsTable)
      .values({
        bookingCode,
        vehicleId: vehicle.id,
        customerName: data.customerName.trim(),
        customerPhone: data.customerPhone.trim(),
        customerEmail: data.customerEmail?.trim() || null,
        startDate: data.startDate,
        endDate: data.endDate,
        totalDays,
        pricePerDayUsd,
        totalUsd,
        pickupLocation: data.pickupLocation.trim(),
        notes: data.notes?.trim() ?? "",
        status,
        adminNotes: data.adminNotes?.trim() ?? "",
        pushToken: null,
      })
      .returning();

    const formatted = formatBookingWithVehicle(
      created,
      vehicle,
      settings,
      "customer",
    );

    res.status(201).json(UpdateBookingStatusResponse.parse(formatted));
  },
);

router.patch(
  "/admin/bookings/:id",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const params = UpdateBookingStatusParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const parsed = UpdateBookingStatusBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const [existing] = await db
      .select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, params.data.id));

    if (!existing) {
      res.status(404).json({ error: "Reserva no encontrada" });
      return;
    }

    const { status, adminNotes, notifyCustomer } = parsed.data;

    if (status === "confirmed" || status === "active") {
      const conflict = await hasDateConflict(
        existing.vehicleId,
        existing.startDate,
        existing.endDate,
        existing.id,
      );
      if (conflict) {
        res.status(409).json({
          error:
            "No se puede confirmar esta reserva porque las fechas chocan con otra reserva confirmada o bloqueo manual.",
        });
        return;
      }
    }

    const [updated] = await db
      .update(bookingsTable)
      .set({
        status,
        adminNotes: adminNotes ?? existing.adminNotes,
        updatedAt: new Date(),
      })
      .where(eq(bookingsTable.id, existing.id))
      .returning();

    const [[vehicle], settings] = await Promise.all([
      db
        .select()
        .from(vehiclesTable)
        .where(eq(vehiclesTable.id, updated.vehicleId)),
      getOrCreateBusinessSettings(),
    ]);

    const shouldNotify =
      notifyCustomer !== false &&
      status !== existing.status &&
      Boolean(updated.pushToken) &&
      Boolean(STATUS_NOTIFICATION_COPY[status]);

    if (shouldNotify && updated.pushToken) {
      const copy = STATUS_NOTIFICATION_COPY[status];
      const vehicleName = vehicle?.name ?? `Vehículo #${updated.vehicleId}`;
      await dispatchExpoPush({
        tokens: [updated.pushToken],
        title: copy.title,
        body: copy.body(vehicleName, updated.bookingCode),
        type: "booking_update",
        bookingId: updated.id,
        data: {
          bookingId: updated.id,
          bookingCode: updated.bookingCode,
          status,
        },
      });
    }

    const formatted = formatBookingWithVehicle(
      updated,
      vehicle,
      settings,
      "customer",
    );

    res.json(UpdateBookingStatusResponse.parse(formatted));
  },
);

export default router;
