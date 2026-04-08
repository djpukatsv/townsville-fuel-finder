/**
 * server/db.ts
 * SQLite database using better-sqlite3 (no server needed, just a file)
 */

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import type { StationRow } from "./qldFuelApi.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "..", "fuel.db");

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS fuel_stations (
      siteId INTEGER PRIMARY KEY,
      siteName TEXT NOT NULL,
      siteBrand TEXT,
      address TEXT,
      suburb TEXT,
      postcode TEXT,
      latitude REAL,
      longitude REAL,
      unleaded91 INTEGER,
      e10 INTEGER,
      premium95 INTEGER,
      premium98 INTEGER,
      diesel INTEGER,
      premiumDiesel INTEGER,
      lastUpdated TEXT,
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS favourites (
      siteId INTEGER PRIMARY KEY
    );

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);
}

export function upsertStations(stations: StationRow[]) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO fuel_stations (
      siteId, siteName, siteBrand, address, suburb, postcode,
      latitude, longitude, unleaded91, e10, premium95, premium98,
      diesel, premiumDiesel, lastUpdated, updatedAt
    ) VALUES (
      @siteId, @siteName, @siteBrand, @address, @suburb, @postcode,
      @latitude, @longitude, @unleaded91, @e10, @premium95, @premium98,
      @diesel, @premiumDiesel, @lastUpdated, datetime('now')
    )
    ON CONFLICT(siteId) DO UPDATE SET
      siteName=excluded.siteName, siteBrand=excluded.siteBrand,
      address=excluded.address, suburb=excluded.suburb, postcode=excluded.postcode,
      latitude=excluded.latitude, longitude=excluded.longitude,
      unleaded91=excluded.unleaded91, e10=excluded.e10,
      premium95=excluded.premium95, premium98=excluded.premium98,
      diesel=excluded.diesel, premiumDiesel=excluded.premiumDiesel,
      lastUpdated=excluded.lastUpdated, updatedAt=datetime('now')
  `);

  const upsertMany = db.transaction((rows: StationRow[]) => {
    for (const row of rows) stmt.run(row);
  });

  upsertMany(stations);

  db.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('lastSync', datetime('now'))`).run();
}

export function getAllStations(): StationRow[] {
  return getDb().prepare("SELECT * FROM fuel_stations ORDER BY siteName").all() as StationRow[];
}

export function getLastSync(): string | null {
  const row = getDb().prepare("SELECT value FROM meta WHERE key='lastSync'").get() as any;
  return row?.value ?? null;
}

export function getFavourites(): number[] {
  return (getDb().prepare("SELECT siteId FROM favourites").all() as any[]).map(r => r.siteId);
}

export function addFavourite(siteId: number) {
  getDb().prepare("INSERT OR IGNORE INTO favourites (siteId) VALUES (?)").run(siteId);
}

export function removeFavourite(siteId: number) {
  getDb().prepare("DELETE FROM favourites WHERE siteId = ?").run(siteId);
}
