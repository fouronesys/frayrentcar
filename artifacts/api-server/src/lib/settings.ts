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
      tagline: "El mejor precio del país · Entrega en todos los aeropuertos de RD",
      whatsappNumber: "18098848355",
      phoneNumber: "+1 (809) 884-8355",
      instagramHandle: "fray_rentcar",
      instagramUrl: "https://www.instagram.com/fray_rentcar",
      address: "República Dominicana · Entrega en todos los aeropuertos",
      businessHours: "Servicio 24/7",
      pickupLocations: DEFAULT_PICKUP_LOCATIONS,
      logoUrl: null,
      whatsappTemplate: DEFAULT_WHATSAPP_TEMPLATE,
      minRentalDays: 4,
      defaultPricingTiers: [],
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
