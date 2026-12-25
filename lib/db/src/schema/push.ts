import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { bookingsTable } from "./bookings";

export const pushDevicesTable = pgTable("push_devices", {
  id: serial("id").primaryKey(),
  expoPushToken: text("expo_push_token").notNull().unique(),
  platform: text("platform").notNull().default("ios"),
  customerPhone: text("customer_phone"),
  isActive: boolean("is_active").notNull().default(true),
  // Consentimiento explícito para publicidad; los avisos de reserva no dependen de él.
  promoOptIn: boolean("promo_opt_in").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const pushNotificationsTable = pgTable("push_notifications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").notNull().default("announcement"),
  bookingId: integer("booking_id").references(() => bookingsTable.id, {
    onDelete: "set null",
  }),
  recipientCount: integer("recipient_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  failureCount: integer("failure_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertPushDeviceSchema = createInsertSchema(pushDevicesTable).omit(
  {
    id: true,
    createdAt: true,
    updatedAt: true,
  },
);
export type InsertPushDevice = z.infer<typeof insertPushDeviceSchema>;
export type PushDeviceRow = typeof pushDevicesTable.$inferSelect;

export const insertPushNotificationSchema = createInsertSchema(
  pushNotificationsTable,
).omit({
  id: true,
  createdAt: true,
});
export type InsertPushNotification = z.infer<
  typeof insertPushNotificationSchema
>;
export type PushNotificationRow = typeof pushNotificationsTable.$inferSelect;
