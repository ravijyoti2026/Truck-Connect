import { db } from "./db";
import {
  users, profiles, loads,
  type Profile, type InsertProfile,
  type Load, type InsertLoad, type UpdateLoadRequest
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { authStorage } from "./replit_integrations/auth/storage"; // Reuse auth storage if needed, or extends

export interface IStorage {
  // Profiles
  getProfile(userId: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;

  // Loads
  getLoads(filters?: { status?: string, userId?: string, role?: 'shipper' | 'driver' }): Promise<Load[]>;
  getLoad(id: number): Promise<Load | undefined>;
  createLoad(load: InsertLoad & { shipperId: string }): Promise<Load>;
  updateLoad(id: number, updates: UpdateLoadRequest): Promise<Load>;
}

export class DatabaseStorage implements IStorage {
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async createProfile(profile: InsertProfile): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values(profile).returning();
    return newProfile;
  }

  async getLoads(filters?: { status?: string, userId?: string, role?: 'shipper' | 'driver' }): Promise<Load[]> {
    let query = db.select().from(loads).orderBy(desc(loads.createdAt));

    if (filters) {
      const conditions = [];
      if (filters.status) {
        conditions.push(eq(loads.status, filters.status as any));
      }
      
      if (filters.role === 'shipper' && filters.userId) {
        // Shipper sees their own loads
        conditions.push(eq(loads.shipperId, filters.userId));
      } else if (filters.role === 'driver' && filters.userId) {
        // Driver sees available loads OR loads they accepted
        // For simplicity in list view, maybe we handle this logic in routes or simpler queries
        // If searching for available: status='posted'
        // If viewing my jobs: driverId=me
      }
      
      if (conditions.length > 0) {
        query.where(and(...conditions));
      }
    }

    return await query;
  }

  async getLoad(id: number): Promise<Load | undefined> {
    const [load] = await db.select().from(loads).where(eq(loads.id, id));
    return load;
  }

  async createLoad(load: InsertLoad & { shipperId: string }): Promise<Load> {
    const [newLoad] = await db.insert(loads).values(load).returning();
    return newLoad;
  }

  async updateLoad(id: number, updates: UpdateLoadRequest): Promise<Load> {
    const [updated] = await db.update(loads)
      .set(updates)
      .where(eq(loads.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
