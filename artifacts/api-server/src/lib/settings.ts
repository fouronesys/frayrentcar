import { eq } from "drizzle-orm";
import {
  db,
  businessSettingsTable,
  DEFAULT_PICKUP_LOCATIONS,
  DEFAULT_WHATSAPP_TEMPLATE,
  type BusinessSettingsRow,
} from "@workspace/db";

export async function getOrCreateBusinessSettings(): Promise<BusinessSettingsRow> {
  const [existing] = await db
    .select()
    .from(businessSettingsTable)
    .where(eq(businessSettingsTable.id, 1));

  if (existing) {
    return existing;
  }

  const [created] = await db
    .insert(businessSettingsTable)
    .values({
      id: 1,
      businessName: "Fray Rent Car",
      tagline: "Alquiler de vehículos en República Dominicana",
      whatsappNumber: "18090000000",
      phoneNumber: "+1 (809) 000-0000",
      instagramHandle: "fray_rentcar",
      instagramUrl: "https://www.instagram.com/fray_rentcar",
      address: "República Dominicana",
      businessHours: "Lunes a Domingo · 8:00 AM - 8:00 PM",
      pickupLocations: DEFAULT_PICKUP_LOCATIONS,
      logoUrl: null,
      whatsappTemplate: DEFAULT_WHATSAPP_TEMPLATE,
    })
    .onConflictDoNothing()
    .returning();

  if (created) {
    return created;
  }

  const [refetched] = await db
    .select()
    .from(businessSettingsTable)
    .where(eq(businessSettingsTable.id, 1));
  return refetched;
}
