/**
 * server/index.ts
 * Express server with tRPC + scheduled fuel price sync
 */

import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "./router.js";
import { fetchLivePrices } from "./qldFuelApi.js";
import { upsertStations } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json());

// tRPC
app.use("/api/trpc", createExpressMiddleware({ router: appRouter, createContext: () => ({}) }));

// Serve built frontend in production
const distPath = path.join(__dirname, "..", "dist", "client");
app.use(express.static(distPath));
app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));

const PORT = parseInt(process.env.PORT ?? "3000");
const server = createServer(app);
server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));

// ── Fuel sync scheduler ───────────────────────────────────────────────────────
async function syncFuel() {
  try {
    console.log("[Sync] Fetching live prices...");
    const stations = await fetchLivePrices();
    upsertStations(stations);
    console.log(`[Sync] ✅ Synced ${stations.length} stations at ${new Date().toISOString()}`);
  } catch (err) {
    console.error("[Sync] ❌ Failed:", err);
  }
}

// Sync immediately on boot, then every 15 minutes
syncFuel();
setInterval(syncFuel, 15 * 60 * 1000);
