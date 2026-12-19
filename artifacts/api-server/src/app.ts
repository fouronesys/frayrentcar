import fs from "fs";
import path from "path";
import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { servePrivacyPolicy } from "./routes/privacy";
import { logger } from "./lib/logger";

const app: Express = express();
app.set("etag", false);
app.set("trust proxy", 1);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

app.use("/api", (req, res, next) => {
  if (!req.path.startsWith("/storage/objects") && !req.path.startsWith("/storage/public-objects")) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
  next();
});

app.use("/api", router);
app.get("/api/privacy", servePrivacyPolicy);
app.get("/privacy", servePrivacyPolicy);

if (process.env.SERVE_STATIC === "true") {
  const adminDistDir = process.env.ADMIN_DIST_DIR
    ? path.resolve(process.env.ADMIN_DIST_DIR)
    : path.resolve(process.cwd(), "public/admin");
  const pwaDistDir = process.env.PWA_DIST_DIR
    ? path.resolve(process.env.PWA_DIST_DIR)
    : path.resolve(process.cwd(), "public/pwa");

  if (fs.existsSync(adminDistDir)) {
    app.use((req, res, next) => {
      if (req.originalUrl === "/admin") {
        res.redirect(301, "/admin/");
        return;
      }
      next();
    });
    app.use(
      "/admin",
      express.static(adminDistDir, {
        index: "index.html",
        maxAge: "1y",
        setHeaders(res, filePath) {
          if (filePath.endsWith(".html") || filePath.includes("favicon")) {
            res.setHeader("Cache-Control", "no-cache");
          }
        },
      }),
    );
    app.get("/admin/*splat", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(path.join(adminDistDir, "index.html"));
    });
  }

  if (fs.existsSync(pwaDistDir)) {
    app.use(
      "/",
      express.static(pwaDistDir, {
        index: "index.html",
        dotfiles: "allow",
        maxAge: "1y",
        setHeaders(res, filePath) {
          if (
            filePath.endsWith(".html") ||
            filePath.endsWith("sw.js") ||
            filePath.includes("favicon")
          ) {
            res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
          }
        },
      }),
    );
    app.get("/{*splat}", (req, res, next) => {
      if (
        req.path.startsWith("/api/") ||
        req.path.startsWith("/admin") ||
        req.path.startsWith("/assets/") ||
        req.path.startsWith("/_expo/")
      ) {
        next();
        return;
      }
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(path.join(pwaDistDir, "index.html"));
    });
  }
}

export default app;
