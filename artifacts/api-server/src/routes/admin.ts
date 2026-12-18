import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  db,
  vehiclesTable,
  bookingsTable,
  pushDevicesTable,
} from "@workspace/db";
import {
  GetAdminSessionResponse,
  GetAdminDashboardResponse,
} from "@workspace/api-zod";
import {
  requireAdminAuth,
  type AuthenticatedRequest,
} from "../middlewares/auth";
import { getOrCreateBusinessSettings } from "../lib/settings";
import { formatBookingWithVehicle } from "./bookings";

const router: IRouter = Router();

router.get(
  "/admin/me",
  requireAdminAuth,
  async (req: AuthenticatedRequest, res): Promise<void> => {
    res.json(
      GetAdminSessionResponse.parse({
        userId: req.userId ?? "",
        authenticated: true,
      }),
    );
  },
);

router.get(
  "/admin/dashboard",
  requireAdminAuth,
  async (_req, res): Promise<void> => {
    const [vehicles, bookings, activeDevices, settings] = await Promise.all([
      db.select().from(vehiclesTable),
      db.select().from(bookingsTable).orderBy(desc(bookingsTable.createdAt)),
      db
        .select({ id: pushDevicesTable.id })
        .from(pushDevicesTable)
        .where(eq(pushDevicesTable.isActive, true)),
      getOrCreateBusinessSettings(),
    ]);

    const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));

    const pendingBookings = bookings.filter((b) => b.status === "pending").length;
    const confirmedBookings = bookings.filter(
      (b) => b.status === "confirmed",
    ).length;
    const activeRentals = bookings.filter((b) => b.status === "active").length;
    const estimatedRevenueUsd = Number(
      bookings
        .filter((b) =>
          ["confirmed", "active", "completed"].includes(b.status),
        )
        .reduce((acc, b) => acc + b.totalUsd, 0)
        .toFixed(2),
    );

    const recentBookings = bookings
      .slice(0, 10)
      .map((b) =>
        formatBookingWithVehicle(
          b,
          vehicleMap.get(b.vehicleId),
          settings,
          "customer",
        ),
      );

    res.json(
      GetAdminDashboardResponse.parse({
        totalVehicles: vehicles.length,
        availableVehicles: vehicles.filter((v) => v.isAvailable).length,
        pendingBookings,
        confirmedBookings,
        activeRentals,
        estimatedRevenueUsd,
        activePushDevices: activeDevices.length,
        recentBookings,
      }),
    );
  },
);

export default router;
