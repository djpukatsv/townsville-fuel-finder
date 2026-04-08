/**
 * server/qldFuelApi.ts
 * Fetches REAL-TIME fuel prices from fuelpricesqld.com.au
 * Updates every 30 minutes when a station changes price.
 */

const API_BASE = "https://fppdirectapi-prod.fuelpricesqld.com.au";
const TOKEN = process.env.QLD_FUEL_API_TOKEN ?? "ef5efa6d-969e-40e4-b206-59f9a9ff89be";
const AUTH = `FPDAPI SubscriberToken=${TOKEN}`;

// Townsville = countryId 21, geoRegionLevel 2, geoRegionId 16
const PARAMS = "?countryId=21&geoRegionLevel=2&geoRegionId=16";

// FuelId → our internal fuel type name
const FUEL_MAP: Record<number, string> = {
  1:  "unleaded91",
  2:  "unleaded91",
  12: "e10",
  5:  "premium95",
  8:  "premium98",
  3:  "diesel",
  14: "premiumDiesel",
};

export interface StationRow {
  siteId: number;
  siteName: string;
  siteBrand: string;
  address: string;
  suburb: string;
  postcode: string;
  latitude: number;
  longitude: number;
  unleaded91: number | null;
  e10: number | null;
  premium95: number | null;
  premium98: number | null;
  diesel: number | null;
  premiumDiesel: number | null;
  lastUpdated: string;
}

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: AUTH, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  return res.json() as Promise<T>;
}

export async function fetchLivePrices(): Promise<StationRow[]> {
  console.log("[FuelAPI] Fetching live prices...");

  const [pricesData, sitesData] = await Promise.all([
    apiFetch<{ SitePrices: any[] }>(`/Price/GetSitesPrices${PARAMS}`),
    apiFetch<{ S: any[] }>(`/Subscriber/GetFullSiteDetails${PARAMS}`),
  ]);

  const siteMap = new Map<number, any>();
  for (const s of sitesData.S) siteMap.set(s.S, s);

  const stationMap = new Map<number, StationRow>();

  for (const p of pricesData.SitePrices) {
    const site = siteMap.get(p.SiteId);
    if (!site) continue;

    const fuelKey = FUEL_MAP[p.FuelId];
    if (!fuelKey) continue;

    // Filter bad prices (< 50¢ or > 400¢, stored as tenths: 500–4000)
    if (p.Price < 500 || p.Price > 4000) continue;

    if (!stationMap.has(p.SiteId)) {
      stationMap.set(p.SiteId, {
        siteId: site.S,
        siteName: site.N,
        siteBrand: site.B,
        address: site.A,
        suburb: site.G,
        postcode: site.P,
        latitude: site.Lat,
        longitude: site.Lng,
        unleaded91: null,
        e10: null,
        premium95: null,
        premium98: null,
        diesel: null,
        premiumDiesel: null,
        lastUpdated: p.TransactionDateUtc,
      });
    }

    const station = stationMap.get(p.SiteId)!;
    (station as any)[fuelKey] = p.Price; // stored as tenths of a cent

    if (p.TransactionDateUtc > station.lastUpdated) {
      station.lastUpdated = p.TransactionDateUtc;
    }
  }

  const result = Array.from(stationMap.values());
  console.log(`[FuelAPI] Got ${result.length} stations`);
  return result;
}
