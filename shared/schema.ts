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
  role: text("role").notNull().$type<"shipper" | "driver" | "admin">(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  companyName: text("company_name").notNull(),
  email: text("email").notNull(),
  phoneNumber: text("phone_number").notNull(),
  verificationStatus: text("verification_status").notNull().default("pending").$type<"pending" | "verified" | "rejected">(),
  isAdmin: boolean("is_admin").notNull().default(false),
  driverLicenseNumber: text("driver_license_number"),
  businessRegistrationNumber: text("business_registration_number"),
  paymentMethodId: text("payment_method_id"), // Mock ID for stored payment method
  bankAccountInfo: text("bank_account_info"), // Mock bank info for payouts
});

// Verification documents table
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: text("type").notNull().$type<"business_license" | "driving_license" | "company_info" | "insurance">(),
  url: text("url").notNull(),
  fileName: text("file_name"),
  status: text("status").notNull().default("pending").$type<"pending" | "verified" | "rejected">(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Truck type options
export const TRUCK_TYPES = [
  "Dry Van",
  "Flatbed", 
  "Reefer",
  "Step Deck",
  "Lowboy",
  "Tanker",
  "Box Truck",
  "Hotshot",
  "Power Only",
  "Other"
] as const;

export type TruckType = typeof TRUCK_TYPES[number];

export const loads = pgTable("loads", {
  id: serial("id").primaryKey(),
  shipperId: varchar("shipper_id").notNull().references(() => users.id),
  driverId: varchar("driver_id").references(() => users.id),
  origin: text("origin").notNull(),
  destination: text("destination").notNull(),
  originLat: numeric("origin_lat"),
  originLng: numeric("origin_lng"),
  destinationLat: numeric("destination_lat"),
  destinationLng: numeric("destination_lng"),
  cargoDetails: text("cargo_details").notNull(),
  weight: integer("weight").notNull(), // in lbs
  price: numeric("price").notNull(), // in dollars
  truckType: text("truck_type").$type<TruckType>(),
  status: text("status").notNull().default("posted").$type<"posted" | "in_progress" | "delivered" | "cancelled">(),
  paymentStatus: text("payment_status").notNull().default("unpaid").$type<"unpaid" | "paid" | "disputed">(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  loadId: integer("load_id").notNull().references(() => loads.id),
  shipperId: varchar("shipper_id").notNull().references(() => users.id),
  driverId: varchar("driver_id").notNull().references(() => users.id),
  amount: numeric("amount").notNull(),
  commission: numeric("commission").notNull(),
  netAmount: numeric("net_amount").notNull(),
  type: text("type").notNull().$type<"payment" | "payout">(),
  status: text("status").notNull().default("pending").$type<"pending" | "completed" | "failed">(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Feature flags table for toggling features
export const featureFlags = pgTable("feature_flags", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  enabled: boolean("enabled").notNull().default(true),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schemas
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true });
export const insertDocumentSchema = createInsertSchema(documents).omit({ id: true, createdAt: true, status: true });
export const insertLoadSchema = createInsertSchema(loads).omit({ id: true, createdAt: true, status: true, driverId: true, paymentStatus: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true, createdAt: true });

// Explicit Types
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;

export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

export type Load = typeof loads.$inferSelect;
export type InsertLoad = z.infer<typeof insertLoadSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type FeatureFlag = typeof featureFlags.$inferSelect;

export type CreateLoadRequest = InsertLoad;
export type UpdateLoadRequest = Partial<InsertLoad> & { status?: Load["status"]; driverId?: string; paymentStatus?: Load["paymentStatus"] };

export type LoadResponse = Load & { shipper?: typeof users.$inferSelect; driver?: typeof users.$inferSelect };
