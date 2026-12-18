import { Readable } from "stream";
import {
  RequestUploadUrlBody,
  RequestUploadUrlResponse,
} from "@workspace/api-zod";
import express, {
  Router,
  type IRouter,
  type Request,
  type Response,
} from "express";

import {
  createLocalUploadTarget,
  InvalidUploadPathError,
  isLocalStorageEnabled,
  readLocalUpload,
  saveLocalUpload,
} from "../lib/localStorage";
import {
  ObjectNotFoundError,
  ObjectStorageService,
} from "../lib/objectStorage";
import { getClerkUserId } from "../middlewares/auth";
import { getClerkProxyHost } from "../middlewares/clerkProxyMiddleware";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

/**
 * POST /storage/uploads/request-url
 *
 * Request a presigned URL for file upload (protected by Clerk admin auth).
 */
router.post(
  "/storage/uploads/request-url",
  async (req: Request, res: Response): Promise<void> => {
    const userId = getClerkUserId(req);
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const parsed = RequestUploadUrlBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Missing or invalid required fields" });
      return;
    }

    try {
      const { name, size, contentType } = parsed.data;

      if (isLocalStorageEnabled()) {
        const host =
          getClerkProxyHost(req) ?? req.get("host") ?? "frayrentcar.com";
        const origin = `${req.protocol}://${host}`;
        const target = createLocalUploadTarget(name, origin);
        res.json(
          RequestUploadUrlResponse.parse({
            uploadURL: target.uploadURL,
            objectPath: target.objectPath,
            metadata: { name, size, contentType },
          }),
        );
        return;
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath =
        objectStorageService.normalizeObjectEntityPath(uploadURL);

      res.json(
        RequestUploadUrlResponse.parse({
          uploadURL,
          objectPath,
          metadata: { name, size, contentType },
        }),
      );
    } catch (error) {
      req.log.error({ err: error }, "Error generating upload URL");
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  },
);

/**
 * PUT /storage/local-upload/*
 *
 * Direct binary upload endpoint used when UPLOADS_DIR persistent volume is enabled
 * (e.g. CapRover deployments). Protected by Clerk admin authentication.
 */
router.put(
  "/storage/local-upload/*path",
  express.raw({ type: "*/*", limit: "25mb" }),
  async (req: Request, res: Response): Promise<void> => {
    if (!isLocalStorageEnabled()) {
      res.status(404).json({ error: "Local storage is not enabled" });
      return;
    }

    const userId = getClerkUserId(req);
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: "Empty upload payload" });
      return;
    }

    try {
      const raw = req.params.path;
      const wildcardPath = Array.isArray(raw) ? raw.join("/") : raw;
      const contentType =
        typeof req.headers["content-type"] === "string"
          ? req.headers["content-type"]
          : "application/octet-stream";

      await saveLocalUpload(wildcardPath, req.body, contentType);
      res.status(200).json({ ok: true, objectPath: `/objects/${wildcardPath}` });
    } catch (error) {
      if (error instanceof InvalidUploadPathError) {
        res.status(400).json({ error: "Invalid upload path" });
        return;
      }
      req.log.error({ err: error }, "Error saving local upload");
      res.status(500).json({ error: "Failed to save uploaded file" });
    }
  },
);

/**
 * GET /storage/public-objects/*
 *
 * Serve public assets from PUBLIC_OBJECT_SEARCH_PATHS.
 */
router.get(
  "/storage/public-objects/*filePath",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const raw = req.params.filePath;
      const filePath = Array.isArray(raw) ? raw.join("/") : raw;
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        res.status(404).json({ error: "File not found" });
        return;
      }

      const response = await objectStorageService.downloadObject(file);

      res.status(response.status);
      response.headers.forEach((value, key) => res.setHeader(key, value));

      if (response.body) {
        const nodeStream = Readable.fromWeb(
          response.body as ReadableStream<Uint8Array>,
        );
        nodeStream.pipe(res);
      } else {
        res.end();
      }
    } catch (error) {
      req.log.error({ err: error }, "Error serving public object");
      res.status(500).json({ error: "Failed to serve public object" });
    }
  },
);

/**
 * GET /storage/objects/*
 *
 * Serve uploaded fleet & brand image entities from storage.
 */
router.get(
  "/storage/objects/*path",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const raw = req.params.path;
      const wildcardPath = Array.isArray(raw) ? raw.join("/") : raw;

      if (isLocalStorageEnabled()) {
        const localFile = await readLocalUpload(wildcardPath);
        if (!localFile) {
          res.status(404).json({ error: "Object not found" });
          return;
        }
        res.status(200);
        res.setHeader("Content-Type", localFile.contentType);
        res.setHeader("Content-Length", String(localFile.size));
        res.setHeader("Cache-Control", "public, max-age=3600");
        localFile.stream.pipe(res);
        return;
      }

      const objectPath = `/objects/${wildcardPath}`;
      const objectFile =
        await objectStorageService.getObjectEntityFile(objectPath);

      const response = await objectStorageService.downloadObject(objectFile);

      res.status(response.status);
      response.headers.forEach((value, key) => res.setHeader(key, value));

      if (response.body) {
        const nodeStream = Readable.fromWeb(
          response.body as ReadableStream<Uint8Array>,
        );
        nodeStream.pipe(res);
      } else {
        res.end();
      }
    } catch (error) {
      if (error instanceof InvalidUploadPathError) {
        res.status(400).json({ error: "Invalid object path" });
        return;
      }
      if (error instanceof ObjectNotFoundError) {
        req.log.warn({ err: error }, "Object not found");
        res.status(404).json({ error: "Object not found" });
        return;
      }
      req.log.error({ err: error }, "Error serving object");
      res.status(500).json({ error: "Failed to serve object" });
    }
  },
);

export default router;
