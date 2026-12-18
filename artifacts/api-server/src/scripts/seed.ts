import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db, vehiclesTable } from "@workspace/db";
import {
  objectStorageClient,
  ObjectStorageService,
} from "../lib/objectStorage";
import { getOrCreateBusinessSettings } from "../lib/settings";
import { logger } from "../lib/logger";

const HONDA_CRV_PHOTOS = [
  {
    localFile: "attached_assets/IMG-20261217-WA0011_1797529399198.jpg",
    objectKey: "uploads/honda-crv-1.jpg",
  },
  {
    localFile: "attached_assets/IMG-20261217-WA0015_1797529399174.jpg",
    objectKey: "uploads/honda-crv-2.jpg",
  },
  {
    localFile: "attached_assets/IMG-20261217-WA0013_1797529399206.jpg",
    objectKey: "uploads/honda-crv-3.jpg",
  },
  {
    localFile: "attached_assets/IMG-20261217-WA0010_1797529399213.jpg",
    objectKey: "uploads/honda-crv-4.jpg",
  },
  {
    localFile: "attached_assets/IMG-20261217-WA0012_1797529399217.jpg",
    objectKey: "uploads/honda-crv-5.jpg",
  },
];

function parseBucketAndPrefix(privateDir: string): {
  bucketName: string;
  prefix: string;
} {
  const normalized = privateDir.startsWith("/")
    ? privateDir.slice(1)
    : privateDir;
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length < 1) {
    throw new Error(`Invalid PRIVATE_OBJECT_DIR: ${privateDir}`);
  }
  return {
    bucketName: parts[0],
    prefix: parts.slice(1).join("/"),
  };
}

async function uploadInitialVehiclePhotos(): Promise<string[]> {
  const storageService = new ObjectStorageService();
  const privateDir = storageService.getPrivateObjectDir();
  const { bucketName, prefix } = parseBucketAndPrefix(privateDir);
  const bucket = objectStorageClient.bucket(bucketName);
  const workspaceRoot = path.resolve(process.cwd(), "../..");

  const urls: string[] = [];

  for (const item of HONDA_CRV_PHOTOS) {
    const gcsPath = prefix ? `${prefix}/${item.objectKey}` : item.objectKey;
    const file = bucket.file(gcsPath);
    const [exists] = await file.exists();

    if (!exists) {
      const absoluteLocalPath = path.resolve(workspaceRoot, item.localFile);
      const buffer = await fs.readFile(absoluteLocalPath);
      await file.save(buffer, {
        contentType: "image/jpeg",
        resumable: false,
      });
      logger.info({ gcsPath }, "Uploaded initial Honda CR-V photo to App Storage");
    }

    urls.push(`/api/storage/objects/${item.objectKey}`);
  }

  return urls;
}

async function runSeed(): Promise<void> {
  await getOrCreateBusinessSettings();
  logger.info("Verified Fray Rent Car business settings");

  const photoUrls = await uploadInitialVehiclePhotos();

  const existing = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.name, "Honda CR-V"));

  if (existing.length === 0) {
    const [created] = await db
      .insert(vehiclesTable)
      .values({
        name: "Honda CR-V",
        brand: "Honda",
        model: "CR-V",
        year: 2021,
        category: "suv",
        transmission: "automatica",
        fuelType: "gasolina",
        seats: 5,
        doors: 4,
        hasAc: true,
        pricePerDayUsd: 75,
        depositUsd: null,
        description:
          "SUV espaciosa y elegante en gris metálico con interior en cuero negro, tablero digital y pantalla táctil. Ideal para ciudad, aeropuertos y viajes por toda República Dominicana. Precio editable por el propietario.",
        features: [
          "Asientos en cuero negro",
          "Pantalla táctil multimedia",
          "Tablero digital",
          "Transmisión automática",
          "Aire acondicionado doble zona",
          "Cámara de reversa",
        ],
        photos: photoUrls,
        isAvailable: true,
        isFeatured: true,
      })
      .returning();

    logger.info({ vehicleId: created.id }, "Seeded initial Honda CR-V vehicle");
  } else {
    logger.info(
      { vehicleId: existing[0].id },
      "Initial Honda CR-V vehicle already exists; skipping insert",
    );
  }
}

runSeed()
  .then(() => {
    logger.info("Seed completed successfully");
    process.exit(0);
  })
  .catch((err) => {
    logger.error({ err }, "Seed failed");
    process.exit(1);
  });
