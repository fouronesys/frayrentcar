import { clerkClient, getAuth } from "@clerk/express";
import type { NextFunction, Request, Response } from "express";
import { logger } from "../lib/logger";

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

// Solo estas cuentas administran el panel. ADMIN_EMAILS (separados por coma) reemplaza la lista.
const DEFAULT_ADMIN_EMAILS = "admin@fourone.com.do,frayrentacar@gmail.com";
const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS?.trim() || DEFAULT_ADMIN_EMAILS)
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);
const CACHE_MS = 5 * 60_000;
const allowedUntil = new Map<string, number>();

export function getClerkUserId(req: Request): string | null {
  const auth = getAuth(req);
  const claims = auth?.sessionClaims as Record<string, unknown> | undefined;
  const claimUserId =
    typeof claims?.userId === "string" ? claims.userId : undefined;
  return claimUserId || auth?.userId || null;
}

async function isAdminUser(clerkId: string): Promise<boolean> {
  if ((allowedUntil.get(clerkId) ?? 0) > Date.now()) return true;
  const user = await clerkClient.users.getUser(clerkId);
  const allowed = user.emailAddresses.some(
    (e) =>
      e.verification?.status === "verified" &&
      ADMIN_EMAILS.has(e.emailAddress.toLowerCase()),
  );
  if (allowed) allowedUntil.set(clerkId, Date.now() + CACHE_MS);
  return allowed;
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = getClerkUserId(req);
  // El ID real de Clerk (no el reclamo personalizado) es el que sirve para consultar la cuenta.
  const clerkId = getAuth(req)?.userId;
  if (!userId || !clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    if (!(await isAdminUser(clerkId))) {
      res.status(403).json({ error: "Esta cuenta no tiene acceso al panel." });
      return;
    }
  } catch (err) {
    logger.error({ err }, "Could not verify admin account");
    res.status(503).json({ error: "No se pudo verificar la cuenta. Intenta de nuevo." });
    return;
  }
  req.userId = userId;
  next();
}
