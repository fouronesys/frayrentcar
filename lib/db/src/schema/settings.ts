import {
  pgTable,
  integer,
  text,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import type { PricingTier } from "./vehicles";

export const DEFAULT_PICKUP_LOCATIONS = [
  "Oficina Fray Rent Car",
  "Aeropuerto Las Américas (SDQ)",
  "Aeropuerto Punta Cana (PUJ)",
  "Aeropuerto Internacional del Cibao (STI)",
  "Entrega a domicilio",
];

export const DEFAULT_WHATSAPP_TEMPLATE =
  "Hola Fray Rent Car, quiero reservar el vehículo {vehicle} del {startDate} al {endDate} ({days} días, estimado ${totalUsd} USD). Mi nombre es {customerName}, tel: {customerPhone}. Punto de entrega: {pickupLocation}. Código de reserva: {bookingCode}.";

export const businessSettingsTable = pgTable("business_settings", {
  id: integer("id").primaryKey().default(1),
  businessName: text("business_name").notNull().default("Fray Rent Car"),
  tagline: text("tagline")
    .notNull()
    .default("Alquiler de vehículos en República Dominicana"),
  whatsappNumber: text("whatsapp_number").notNull().default("18090000000"),
  phoneNumber: text("phone_number").notNull().default("+1 (809) 000-0000"),
  instagramHandle: text("instagram_handle").notNull().default("fray_rentcar"),
  instagramUrl: text("instagram_url")
    .notNull()
    .default("https://www.instagram.com/fray_rentcar"),
  address: text("address").notNull().default("República Dominicana"),
  businessHours: text("business_hours")
    .notNull()
    .default("Lunes a Domingo · 8:00 AM - 8:00 PM"),
  pickupLocations: jsonb("pickup_locations")
    .$type<string[]>()
    .notNull()
    .default(DEFAULT_PICKUP_LOCATIONS),
  logoUrl: text("logo_url"),
  whatsappTemplate: text("whatsapp_template")
    .notNull()
    .default(DEFAULT_WHATSAPP_TEMPLATE),
  minRentalDays: integer("min_rental_days").notNull().default(4),
  defaultPricingTiers: jsonb("default_pricing_tiers")
    .$type<PricingTier[]>()
    .notNull()
    .default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertBusinessSettingsSchema = createInsertSchema(
  businessSettingsTable,
).omit({
  updatedAt: true,
});
export type BusinessSettingsRow = typeof businessSettingsTable.$inferSelect;
