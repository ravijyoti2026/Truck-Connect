import { pgTable, text, serial, integer, boolean, timestamp, numeric, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";
import { relations } from "drizzle-orm";

// Export auth models
export * from "./models/auth";

// Profiles table to store role and additional info
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: text("role").notNull().$type<"shipper" | "driver">(),
  companyName: text("company_name").notNull(),
  phoneNumber: text("phone_number").notNull(),
});

export const loads = pgTable("loads", {
  id: serial("id").primaryKey(),
  shipperId: varchar("shipper_id").notNull().references(() => users.id),
  driverId: varchar("driver_id").references(() => users.id),
  origin: text("origin").notNull(),
  destination: text("destination").notNull(),
  cargoDetails: text("cargo_details").notNull(),
  weight: integer("weight").notNull(), // in lbs
  price: numeric("price").notNull(), // in dollars
  status: text("status").notNull().default("posted").$type<"posted" | "in_progress" | "delivered" | "cancelled">(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Schemas
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true });
export const insertLoadSchema = createInsertSchema(loads).omit({ id: true, createdAt: true, status: true, driverId: true });

// Explicit Types
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;

export type Load = typeof loads.$inferSelect;
export type InsertLoad = z.infer<typeof insertLoadSchema>;

export type CreateLoadRequest = InsertLoad;
export type UpdateLoadRequest = Partial<InsertLoad> & { status?: Load["status"]; driverId?: string };

export type LoadResponse = Load & { shipper?: typeof users.$inferSelect; driver?: typeof users.$inferSelect };
