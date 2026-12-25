import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  db,
  pushDevicesTable,
  pushNotificationsTable,
} from "@workspace/db";
import {
  RegisterPushDeviceBody,
  RegisterPushDeviceResponse,
  SendPushBroadcastBody,
  ListPushHistoryResponse,
} from "@workspace/api-zod";
import { requireAdminAuth } from "../middlewares/auth";
import { dispatchExpoPush, getPromoPushTokens } from "../lib/expoPush";

const router: IRouter = Router();

router.post("/push/register", async (req, res): Promise<void> => {
  const parsed = RegisterPushDeviceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { expoPushToken, platform, customerPhone, promoOptIn } =
    parsed.data;
  const trimmedToken = expoPushToken.trim();

  const [existing] = await db
    .select()
    .from(pushDevicesTable)
    .where(eq(pushDevicesTable.expoPushToken, trimmedToken));

  if (existing) {
    const [updated] = await db
      .update(pushDevicesTable)
      .set({
        platform,
        customerPhone: customerPhone?.trim() || existing.customerPhone,
        isActive: true,
        promoOptIn: promoOptIn ?? existing.promoOptIn,
        updatedAt: new Date(),
      })
      .where(eq(pushDevicesTable.id, existing.id))
      .returning();

    res.json(RegisterPushDeviceResponse.parse(updated));
    return;
  }

  const [created] = await db
    .insert(pushDevicesTable)
    .values({
      expoPushToken: trimmedToken,
      platform,
      customerPhone: customerPhone?.trim() || null,
      isActive: true,
      promoOptIn: promoOptIn ?? false,
    })
    .returning();

  res.json(RegisterPushDeviceResponse.parse(created));
});

router.post(
  "/admin/push/broadcast",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const parsed = SendPushBroadcastBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const tokens = await getPromoPushTokens();
    const record = await dispatchExpoPush({
      tokens,
      title: parsed.data.title.trim(),
      body: parsed.data.body.trim(),
      type: parsed.data.type ?? "promo",
      data: { type: parsed.data.type ?? "promo" },
    });

    res.status(201).json(record);
  },
);

router.get(
  "/admin/push/history",
  requireAdminAuth,
  async (_req, res): Promise<void> => {
    const [activeTokens, notifications] = await Promise.all([
      getPromoPushTokens(),
      db
        .select()
        .from(pushNotificationsTable)
        .orderBy(desc(pushNotificationsTable.createdAt))
        .limit(50),
    ]);

    res.json(
      ListPushHistoryResponse.parse({
        activeDevicesCount: activeTokens.length,
        notifications,
      }),
    );
  },
);

export default router;
