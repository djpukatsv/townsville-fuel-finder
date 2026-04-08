/**
 * server/router.ts
 * tRPC API routes
 */

import { initTRPC } from "@trpc/server";
import { z } from "zod";
import {
  getAllStations, getLastSync, upsertStations,
  getFavourites, addFavourite, removeFavourite,
} from "./db.js";
import { fetchLivePrices } from "./qldFuelApi.js";

const t = initTRPC.create();
export const router = t.router;
export const procedure = t.procedure;

export const appRouter = router({
  fuel: router({
    list: procedure.query(() => {
      return {
        stations: getAllStations(),
        lastSync: getLastSync(),
      };
    }),

    refresh: procedure.mutation(async () => {
      const stations = await fetchLivePrices();
      upsertStations(stations);
      return { count: stations.length, syncedAt: new Date().toISOString() };
    }),
  }),

  favourites: router({
    list: procedure.query(() => getFavourites()),
    add: procedure.input(z.object({ siteId: z.number() })).mutation(({ input }) => {
      addFavourite(input.siteId);
      return { success: true };
    }),
    remove: procedure.input(z.object({ siteId: z.number() })).mutation(({ input }) => {
      removeFavourite(input.siteId);
      return { success: true };
    }),
  }),
});

export type AppRouter = typeof appRouter;
