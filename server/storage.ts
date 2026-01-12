import { db } from "./db";
import {
  users, profiles, loads, documents,
  type Profile, type InsertProfile,
  type Load, type InsertLoad, type UpdateLoadRequest,
  type Document, type InsertDocument
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // Profiles
  getProfile(userId: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile>;

  // Documents
  getDocuments(userId: string): Promise<Document[]>;
  createDocument(doc: InsertDocument): Promise<Document>;
  deleteDocument(id: number): Promise<void>;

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
    const [newProfile] = await db.insert(profiles).values(profile as any).returning();
    return newProfile;
  }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    const [updated] = await db.update(profiles)
      .set(updates as any)
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  }

  async getDocuments(userId: string): Promise<Document[]> {
    return await db.select().from(documents).where(eq(documents.userId, userId));
  }

  async createDocument(doc: InsertDocument): Promise<Document> {
    const [newDoc] = await db.insert(documents).values(doc as any).returning();
    return newDoc;
  }

  async deleteDocument(id: number): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id));
  }

  async getLoads(filters?: { status?: string, userId?: string, role?: 'shipper' | 'driver' }): Promise<Load[]> {
    let query = db.select().from(loads).orderBy(desc(loads.createdAt));

    if (filters) {
      const conditions = [];
      if (filters.status) {
        conditions.push(eq(loads.status, filters.status as any));
      }
      
      if (filters.role === 'shipper' && filters.userId) {
        conditions.push(eq(loads.shipperId, filters.userId));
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
