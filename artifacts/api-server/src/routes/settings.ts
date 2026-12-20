import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, businessSettingsTable } from "@workspace/db";
import {
  GetBusinessSettingsResponse,
  UpdateBusinessSettingsBody,
  UpdateBusinessSettingsResponse,
} from "@workspace/api-zod";
import { requireAdminAuth } from "../middlewares/auth";
import { getOrCreateBusinessSettings } from "../lib/settings";
import { normalizePricingTiers } from "../lib/pricing";

const router: IRouter = Router();

router.get("/settings", async (_req, res): Promise<void> => {
  const settings = await getOrCreateBusinessSettings();
  res.json(GetBusinessSettingsResponse.parse(settings));
});

router.patch(
  "/admin/settings",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const parsed = UpdateBusinessSettingsBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    await getOrCreateBusinessSettings();

    const [updated] = await db
      .update(businessSettingsTable)
      .set({
        ...parsed.data,
        ...(parsed.data.defaultPricingTiers !== undefined
          ? {
              defaultPricingTiers: normalizePricingTiers(
                parsed.data.defaultPricingTiers,
              ),
            }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(businessSettingsTable.id, 1))
      .returning();

    res.json(UpdateBusinessSettingsResponse.parse(updated));
  },
);

export default router;
