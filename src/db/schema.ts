import { jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/**
 * L'application est « local-first » : toutes les données vivent sur l'appareil
 * (localStorage) pour fonctionner hors-ligne, y compris dans l'APK Android.
 * PostgreSQL sert de sauvegarde/synchronisation optionnelle lorsqu'il y a du réseau.
 */
export const deviceStates = pgTable("device_states", {
  id: serial("id").primaryKey(),
  deviceId: text("device_id").notNull().unique(),
  displayName: text("display_name").notNull().default("Utilisateur"),
  payload: jsonb("payload").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
