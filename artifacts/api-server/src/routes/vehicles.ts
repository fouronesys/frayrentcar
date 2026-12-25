import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, vehiclesTable, vehicleBlocksTable } from "@workspace/db";
import {
  ListVehiclesQueryParams,
  ListVehiclesResponse,
  CreateVehicleBody,
  GetVehicleParams,
  GetVehicleResponse,
  UpdateVehicleParams,
  UpdateVehicleBody,
  UpdateVehicleResponse,
  DeleteVehicleParams,
  GetVehicleAvailabilityParams,
  GetVehicleAvailabilityResponse,
  ListVehicleBlocksParams,
  ListVehicleBlocksResponse,
  CreateVehicleBlockParams,
  CreateVehicleBlockBody,
  DeleteVehicleBlockParams,
} from "@workspace/api-zod";
import { requireAdminAuth } from "../middlewares/auth";
import {
  getUnavailableVehicleIdsForRange,
  getVehicleUnavailableRanges,
} from "../lib/availability";
import { isValidDateString } from "../lib/dates";
import { normalizePricingTiers } from "../lib/pricing";

const router: IRouter = Router();

router.get("/vehicles", async (req, res): Promise<void> => {
  const queryParsed = ListVehiclesQueryParams.safeParse(req.query);
  if (!queryParsed.success) {
    res.status(400).json({ error: queryParsed.error.message });
    return;
  }

  const { category, search, availableOnly, startDate, endDate } =
    queryParsed.data;

  let busyIds: Set<number> | null = null;
  if (startDate || endDate) {
    if (!startDate || !endDate) {
      res.status(400).json({
        error: "Debes indicar tanto la fecha de inicio como la de devolución",
      });
      return;
    }
    if (!isValidDateString(startDate) || !isValidDateString(endDate)) {
      res.status(400).json({
        error: "Las fechas deben tener formato YYYY-MM-DD válido",
      });
      return;
    }
    if (endDate < startDate) {
      res.status(400).json({
        error: "La fecha de devolución no puede ser anterior a la de inicio",
      });
      return;
    }
    busyIds = await getUnavailableVehicleIdsForRange(startDate, endDate);
  }

  const rows = await db
    .select()
    .from(vehiclesTable)
    .orderBy(desc(vehiclesTable.isFeatured), desc(vehiclesTable.createdAt));

  const filtered = rows.filter((v) => {
    if ((availableOnly || busyIds !== null) && !v.isAvailable) return false;
    if (busyIds !== null && busyIds.has(v.id)) return false;
    if (category && category !== "all" && v.category !== category) return false;
    if (search && search.trim().length > 0) {
      const needle = search.trim().toLowerCase();
      const haystack =
        `${v.name} ${v.brand} ${v.model} ${v.year} ${v.category} ${v.description}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  res.json(ListVehiclesResponse.parse(filtered));
});

router.post("/vehicles", requireAdminAuth, async (req, res): Promise<void> => {
  const parsed = CreateVehicleBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid vehicle payload");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [created] = await db
    .insert(vehiclesTable)
    .values({
      ...parsed.data,
      seats: parsed.data.seats ?? 5,
      doors: parsed.data.doors ?? 4,
      hasAc: parsed.data.hasAc ?? true,
      depositUsd: parsed.data.depositUsd ?? null,
      pricingTiers: normalizePricingTiers(parsed.data.pricingTiers),
      description: parsed.data.description ?? "",
      features: parsed.data.features ?? [],
      photos: parsed.data.photos ?? [],
      isAvailable: parsed.data.isAvailable ?? true,
      isFeatured: parsed.data.isFeatured ?? false,
    })
    .returning();

  res.status(201).json(GetVehicleResponse.parse(created));
});

router.get("/vehicles/:id", async (req, res): Promise<void> => {
  const params = GetVehicleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [vehicle] = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.id, params.data.id));

  if (!vehicle) {
    res.status(404).json({ error: "Vehículo no encontrado" });
    return;
  }

  res.json(GetVehicleResponse.parse(vehicle));
});

router.patch(
  "/vehicles/:id",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const params = UpdateVehicleParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const parsed = UpdateVehicleBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const [updated] = await db
      .update(vehiclesTable)
      .set({
        ...parsed.data,
        ...(parsed.data.pricingTiers !== undefined
          ? { pricingTiers: normalizePricingTiers(parsed.data.pricingTiers) }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(vehiclesTable.id, params.data.id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Vehículo no encontrado" });
      return;
    }

    res.json(UpdateVehicleResponse.parse(updated));
  },
);

router.delete(
  "/vehicles/:id",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const params = DeleteVehicleParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const [deleted] = await db
      .delete(vehiclesTable)
      .where(eq(vehiclesTable.id, params.data.id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Vehículo no encontrado" });
      return;
    }

    res.sendStatus(204);
  },
);

router.get("/vehicles/:id/availability", async (req, res): Promise<void> => {
  const params = GetVehicleAvailabilityParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [vehicle] = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.id, params.data.id));

  if (!vehicle) {
    res.status(404).json({ error: "Vehículo no encontrado" });
    return;
  }

  const { ranges, dates } = await getVehicleUnavailableRanges(vehicle.id);

  res.json(
    GetVehicleAvailabilityResponse.parse({
      vehicleId: vehicle.id,
      isAvailable: vehicle.isAvailable,
      // Ruta pública: sin códigos de reserva ni motivos internos.
      unavailableRanges: ranges.map((r) => ({ ...r, reason: null })),
      unavailableDates: dates,
    }),
  );
});

router.get(
  "/vehicles/:id/blocks",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const params = ListVehicleBlocksParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const blocks = await db
      .select()
      .from(vehicleBlocksTable)
      .where(eq(vehicleBlocksTable.vehicleId, params.data.id))
      .orderBy(vehicleBlocksTable.startDate);

    res.json(ListVehicleBlocksResponse.parse(blocks));
  },
);

router.post(
  "/vehicles/:id/blocks",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const params = CreateVehicleBlockParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const parsed = CreateVehicleBlockBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const { startDate, endDate, reason } = parsed.data;
    if (!isValidDateString(startDate) || !isValidDateString(endDate)) {
      res
        .status(400)
        .json({ error: "Las fechas deben tener formato YYYY-MM-DD válido" });
      return;
    }
    if (endDate < startDate) {
      res
        .status(400)
        .json({ error: "La fecha de fin no puede ser anterior a la de inicio" });
      return;
    }

    const [vehicle] = await db
      .select({ id: vehiclesTable.id })
      .from(vehiclesTable)
      .where(eq(vehiclesTable.id, params.data.id));

    if (!vehicle) {
      res.status(404).json({ error: "Vehículo no encontrado" });
      return;
    }

    const [created] = await db
      .insert(vehicleBlocksTable)
      .values({
        vehicleId: vehicle.id,
        startDate,
        endDate,
        reason: reason && reason.trim().length > 0 ? reason.trim() : "Bloqueo manual",
      })
      .returning();

    res.status(201).json(created);
  },
);

router.delete(
  "/vehicles/:id/blocks/:blockId",
  requireAdminAuth,
  async (req, res): Promise<void> => {
    const params = DeleteVehicleBlockParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const [deleted] = await db
      .delete(vehicleBlocksTable)
      .where(
        and(
          eq(vehicleBlocksTable.id, params.data.blockId),
          eq(vehicleBlocksTable.vehicleId, params.data.id),
        ),
      )
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Bloqueo no encontrado" });
      return;
    }

    res.sendStatus(204);
  },
);

export default router;
