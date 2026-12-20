import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  doublePrecision,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export interface PricingTier {
  minDays: number;
  mode: "discount_percent" | "fixed_daily_usd";
  value: number;
}

export const vehiclesTable = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  brand: text("brand").notNull(),
  model: text("model").notNull(),
  year: integer("year").notNull(),
  category: text("category").notNull().default("suv"),
  transmission: text("transmission").notNull().default("automatica"),
  fuelType: text("fuel_type").notNull().default("gasolina"),
  seats: integer("seats").notNull().default(5),
  doors: integer("doors").notNull().default(4),
  hasAc: boolean("has_ac").notNull().default(true),
  pricePerDayUsd: doublePrecision("price_per_day_usd").notNull(),
  depositUsd: doublePrecision("deposit_usd"),
  pricingTiers: jsonb("pricing_tiers").$type<PricingTier[]>().notNull().default([]),
  description: text("description").notNull().default(""),
  features: jsonb("features").$type<string[]>().notNull().default([]),
  photos: jsonb("photos").$type<string[]>().notNull().default([]),
  isAvailable: boolean("is_available").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const vehicleBlocksTable = pgTable("vehicle_blocks", {
  id: serial("id").primaryKey(),
  vehicleId: integer("vehicle_id")
    .notNull()
    .references(() => vehiclesTable.id, { onDelete: "cascade" }),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  reason: text("reason").notNull().default("Bloqueo manual"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertVehicleSchema = createInsertSchema(vehiclesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type VehicleRow = typeof vehiclesTable.$inferSelect;

export const insertVehicleBlockSchema = createInsertSchema(
  vehicleBlocksTable,
).omit({
  id: true,
  createdAt: true,
});
export type InsertVehicleBlock = z.infer<typeof insertVehicleBlockSchema>;
export type VehicleBlockRow = typeof vehicleBlocksTable.$inferSelect;
