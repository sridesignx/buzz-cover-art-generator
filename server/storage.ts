import { users, type User, type InsertUser, coverImages, type CoverImage, type InsertCoverImage, type EventSeed, sharedCovers, type SharedCover, type InsertSharedCover } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

// In-memory cache for event seeds (persists for lifetime of server process)
let cachedEventSeeds: EventSeed[] | null = null;

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createCoverImage(coverImage: InsertCoverImage): Promise<CoverImage>;
  getCoverImage(id: number): Promise<CoverImage | undefined>;
  getCoverImages(): Promise<CoverImage[]>;
  getEventSeeds(): EventSeed[] | null;
  setEventSeeds(seeds: EventSeed[]): void;
  createSharedCover(cover: InsertSharedCover): Promise<SharedCover>;
  getSharedCover(id: string): Promise<SharedCover | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createCoverImage(insertCoverImage: InsertCoverImage): Promise<CoverImage> {
    const [coverImage] = await db
      .insert(coverImages)
      .values(insertCoverImage as any)
      .returning();
    return coverImage;
  }

  async getCoverImage(id: number): Promise<CoverImage | undefined> {
    const [coverImage] = await db.select().from(coverImages).where(eq(coverImages.id, id));
    return coverImage || undefined;
  }

  async getCoverImages(): Promise<CoverImage[]> {
    return await db.select().from(coverImages);
  }

  getEventSeeds(): EventSeed[] | null {
    return cachedEventSeeds;
  }

  setEventSeeds(seeds: EventSeed[]): void {
    cachedEventSeeds = seeds;
  }

  async createSharedCover(insertCover: InsertSharedCover): Promise<SharedCover> {
    const [cover] = await db
      .insert(sharedCovers)
      .values(insertCover)
      .returning();
    return cover;
  }

  async getSharedCover(id: string): Promise<SharedCover | undefined> {
    const [cover] = await db.select().from(sharedCovers).where(eq(sharedCovers.id, id));
    return cover || undefined;
  }
}

export const storage = new DatabaseStorage();
