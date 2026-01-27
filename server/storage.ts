import { db } from "./db";
import {
  users, profiles, loads, documents, transactions, featureFlags,
  type Profile, type InsertProfile,
  type Load, type InsertLoad, type UpdateLoadRequest,
  type Document, type InsertDocument,
  type Transaction, type InsertTransaction,
  type FeatureFlag,
  type User
} from "@shared/schema";
import { eq, and, desc, or } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(userId: string): Promise<User | undefined>;
  
  // Profiles
  getProfile(userId: string): Promise<Profile | undefined>;
  getProfileById(id: number): Promise<Profile | undefined>;
  getPendingProfiles(): Promise<Profile[]>;
  getAllProfiles(): Promise<Profile[]>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile>;
  updateProfileById(id: number, updates: Partial<Profile>): Promise<Profile>;

  // Documents
  getDocuments(userId: string): Promise<Document[]>;
  getAllDocuments(): Promise<Document[]>;
  createDocument(doc: InsertDocument): Promise<Document>;
  deleteDocument(id: number): Promise<void>;

  // Loads
  getLoads(filters?: { status?: string, userId?: string, role?: 'shipper' | 'driver' }): Promise<Load[]>;
  getLoad(id: number): Promise<Load | undefined>;
  createLoad(load: InsertLoad & { shipperId: string }): Promise<Load>;
  updateLoad(id: number, updates: UpdateLoadRequest): Promise<Load>;

  // Transactions
  getTransactions(userId: string): Promise<Transaction[]>;
  getAllTransactions(): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;

  // Feature Flags
  getFeatureFlag(key: string): Promise<FeatureFlag | undefined>;
  setFeatureFlag(key: string, enabled: boolean, description?: string): Promise<FeatureFlag>;
}

export class DatabaseStorage implements IStorage {
  async getUser(userId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    return user;
  }

  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async getProfileById(id: number): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, id));
    return profile;
  }

  async getPendingProfiles(): Promise<Profile[]> {
    return await db.select().from(profiles).where(eq(profiles.verificationStatus, 'pending'));
  }

  async getAllProfiles(): Promise<Profile[]> {
    return await db.select().from(profiles);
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

  async updateProfileById(id: number, updates: Partial<Profile>): Promise<Profile> {
    const [updated] = await db.update(profiles)
      .set(updates as any)
      .where(eq(profiles.id, id))
      .returning();
    return updated;
  }

  async getDocuments(userId: string): Promise<Document[]> {
    return await db.select().from(documents).where(eq(documents.userId, userId));
  }

  async getAllDocuments(): Promise<Document[]> {
    return await db.select().from(documents);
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
      } else if (filters.role === 'driver' && filters.userId) {
        conditions.push(or(eq(loads.driverId, filters.userId), eq(loads.status, 'posted')));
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

  async getTransactions(userId: string): Promise<Transaction[]> {
    return await db.select().from(transactions).where(or(eq(transactions.shipperId, userId), eq(transactions.driverId, userId))).orderBy(desc(transactions.createdAt));
  }

  async getAllTransactions(): Promise<Transaction[]> {
    return await db.select().from(transactions).orderBy(desc(transactions.createdAt));
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [newTransaction] = await db.insert(transactions).values(transaction as any).returning();
    return newTransaction;
  }

  async getFeatureFlag(key: string): Promise<FeatureFlag | undefined> {
    const [flag] = await db.select().from(featureFlags).where(eq(featureFlags.key, key));
    return flag;
  }

  async setFeatureFlag(key: string, enabled: boolean, description?: string): Promise<FeatureFlag> {
    const existing = await this.getFeatureFlag(key);
    if (existing) {
      const [updated] = await db.update(featureFlags)
        .set({ enabled, description, updatedAt: new Date() })
        .where(eq(featureFlags.key, key))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(featureFlags)
        .values({ key, enabled, description })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();
