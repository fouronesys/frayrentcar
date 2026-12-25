import { and, eq, inArray } from "drizzle-orm";
import {
  db,
  pushDevicesTable,
  pushNotificationsTable,
  type PushNotificationRow,
} from "@workspace/db";
import { logger } from "./logger";

const EXPO_PUSH_API_URL = "https://exp.host/--/api/v2/push/send";

interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  sound?: "default";
  data?: Record<string, unknown>;
}

interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: { error?: string };
}

function isExpoPushToken(token: string): boolean {
  return (
    token.startsWith("ExponentPushToken[") ||
    token.startsWith("ExpoPushToken[")
  );
}

export async function dispatchExpoPush(params: {
  tokens: string[];
  title: string;
  body: string;
  type: "booking_update" | "promo" | "announcement";
  bookingId?: number | null;
  data?: Record<string, unknown>;
}): Promise<PushNotificationRow> {
  const uniqueTokens = Array.from(
    new Set(params.tokens.map((t) => t.trim()).filter(Boolean)),
  );
  const validTokens = uniqueTokens.filter(isExpoPushToken);
  const invalidTokensCount = uniqueTokens.length - validTokens.length;

  let successCount = 0;
  let failureCount = invalidTokensCount;
  const deadTokens: string[] = [];

  for (let i = 0; i < validTokens.length; i += 100) {
    const chunk = validTokens.slice(i, i + 100);
    const messages: ExpoPushMessage[] = chunk.map((token) => ({
      to: token,
      title: params.title,
      body: params.body,
      sound: "default",
      data: params.data,
    }));

    try {
      const response = await fetch(EXPO_PUSH_API_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip, deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messages),
      });

      if (!response.ok) {
        logger.error(
          { status: response.status, chunkSize: chunk.length },
          "Expo push API returned non-OK status",
        );
        failureCount += chunk.length;
        continue;
      }

      const payload = (await response.json()) as { data?: ExpoPushTicket[] };
      const tickets = Array.isArray(payload.data) ? payload.data : [];

      tickets.forEach((ticket, idx) => {
        if (ticket.status === "ok") {
          successCount += 1;
        } else {
          failureCount += 1;
          if (ticket.details?.error === "DeviceNotRegistered") {
            deadTokens.push(chunk[idx]);
          }
          logger.warn(
            {
              error: ticket.details?.error ?? ticket.message,
              tokenSuffix: chunk[idx]?.slice(-8),
            },
            "Expo push delivery failed for device",
          );
        }
      });
    } catch (err) {
      logger.error({ err }, "Failed to reach Expo push API");
      failureCount += chunk.length;
    }
  }

  if (deadTokens.length > 0) {
    await db
      .update(pushDevicesTable)
      .set({ isActive: false, updatedAt: new Date() })
      .where(inArray(pushDevicesTable.expoPushToken, deadTokens));
  }

  const [record] = await db
    .insert(pushNotificationsTable)
    .values({
      title: params.title,
      body: params.body,
      type: params.type,
      bookingId: params.bookingId ?? null,
      recipientCount: uniqueTokens.length,
      successCount,
      failureCount,
    })
    .returning();

  return record;
}

// Envíos masivos: solo dispositivos que aceptaron recibir promociones.
export async function getPromoPushTokens(): Promise<string[]> {
  const rows = await db
    .select({ token: pushDevicesTable.expoPushToken })
    .from(pushDevicesTable)
    .where(
      and(
        eq(pushDevicesTable.isActive, true),
        eq(pushDevicesTable.promoOptIn, true),
      ),
    );
  return rows.map((r) => r.token);
}
