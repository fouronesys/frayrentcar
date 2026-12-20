import { and, eq, inArray, ne } from "drizzle-orm";
import { db, bookingsTable, vehicleBlocksTable } from "@workspace/db";
import { expandDateRange, rangesOverlap } from "./dates";

export interface UnavailableRange {
  startDate: string;
  endDate: string;
  source: "booking" | "manual_block";
  reason: string | null;
}

export async function getVehicleUnavailableRanges(
  vehicleId: number,
  excludeBookingId?: number,
): Promise<{ ranges: UnavailableRange[]; dates: string[] }> {
  const bookingConditions = [
    eq(bookingsTable.vehicleId, vehicleId),
    inArray(bookingsTable.status, ["confirmed", "active"]),
  ];

  if (excludeBookingId !== undefined) {
    bookingConditions.push(ne(bookingsTable.id, excludeBookingId));
  }

  const [confirmedBookings, manualBlocks] = await Promise.all([
    db
      .select({
        startDate: bookingsTable.startDate,
        endDate: bookingsTable.endDate,
        bookingCode: bookingsTable.bookingCode,
      })
      .from(bookingsTable)
      .where(and(...bookingConditions)),
    db
      .select({
        startDate: vehicleBlocksTable.startDate,
        endDate: vehicleBlocksTable.endDate,
        reason: vehicleBlocksTable.reason,
      })
      .from(vehicleBlocksTable)
      .where(eq(vehicleBlocksTable.vehicleId, vehicleId)),
  ]);

  const ranges: UnavailableRange[] = [
    ...confirmedBookings.map((b) => ({
      startDate: b.startDate,
      endDate: b.endDate,
      source: "booking" as const,
      reason: `Reserva ${b.bookingCode}`,
    })),
    ...manualBlocks.map((bl) => ({
      startDate: bl.startDate,
      endDate: bl.endDate,
      source: "manual_block" as const,
      reason: bl.reason,
    })),
  ].sort((a, b) => a.startDate.localeCompare(b.startDate));

  const dateSet = new Set<string>();
  for (const r of ranges) {
    for (const d of expandDateRange(r.startDate, r.endDate)) {
      dateSet.add(d);
    }
  }

  return {
    ranges,
    dates: Array.from(dateSet).sort(),
  };
}

export async function hasDateConflict(
  vehicleId: number,
  startDate: string,
  endDate: string,
  excludeBookingId?: number,
): Promise<boolean> {
  const { ranges } = await getVehicleUnavailableRanges(
    vehicleId,
    excludeBookingId,
  );
  return ranges.some((r) =>
    rangesOverlap(startDate, endDate, r.startDate, r.endDate),
  );
}

export async function getUnavailableVehicleIdsForRange(
  startDate: string,
  endDate: string,
): Promise<Set<number>> {
  const [confirmedBookings, manualBlocks] = await Promise.all([
    db
      .select({
        vehicleId: bookingsTable.vehicleId,
        startDate: bookingsTable.startDate,
        endDate: bookingsTable.endDate,
      })
      .from(bookingsTable)
      .where(inArray(bookingsTable.status, ["confirmed", "active"])),
    db
      .select({
        vehicleId: vehicleBlocksTable.vehicleId,
        startDate: vehicleBlocksTable.startDate,
        endDate: vehicleBlocksTable.endDate,
      })
      .from(vehicleBlocksTable),
  ]);

  const busyIds = new Set<number>();
  for (const b of confirmedBookings) {
    if (rangesOverlap(startDate, endDate, b.startDate, b.endDate)) {
      busyIds.add(b.vehicleId);
    }
  }
  for (const bl of manualBlocks) {
    if (rangesOverlap(startDate, endDate, bl.startDate, bl.endDate)) {
      busyIds.add(bl.vehicleId);
    }
  }
  return busyIds;
}
