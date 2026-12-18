import { getAuth } from "@clerk/express";
import type { NextFunction, Request, Response } from "express";

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export function getClerkUserId(req: Request): string | null {
  const auth = getAuth(req);
  const claims = auth?.sessionClaims as Record<string, unknown> | undefined;
  const claimUserId =
    typeof claims?.userId === "string" ? claims.userId : undefined;
  return claimUserId || auth?.userId || null;
}

export function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const userId = getClerkUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
}
