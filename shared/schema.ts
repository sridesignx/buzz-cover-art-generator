import { pgTable, text, serial, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const coverImages = pgTable("cover_images", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  style: text("style").notNull(), // 'photographic', 'gradient', 'solid'
  imageUrl: text("image_url").notNull(),
  prompt: text("prompt").notNull(),
  settings: jsonb("settings"), // Store gradient/solid color settings
});

export const sharedCovers = pgTable("shared_covers", {
  id: text("id").primaryKey(), // Short unique ID for URL
  title: text("title").notNull(),
  eventDate: text("event_date"),
  eventTime: text("event_time"),
  eventVenue: text("event_venue"),
  additionalInfo: text("additional_info"),
  imageData: text("image_data").notNull(), // Base64 image data
  createdAt: text("created_at").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertCoverImageSchema = createInsertSchema(coverImages).omit({
  id: true,
});

export const insertSharedCoverSchema = createInsertSchema(sharedCovers);

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertCoverImage = z.infer<typeof insertCoverImageSchema>;
export type CoverImage = typeof coverImages.$inferSelect;
export type InsertSharedCover = z.infer<typeof insertSharedCoverSchema>;
export type SharedCover = typeof sharedCovers.$inferSelect;

// API request/response types
export const generateImageRequestSchema = z.object({
  title: z.string().min(1),
  style: z.enum(['none', 'photographic', 'gradient', 'solid']),
  eventType: z.string().optional(),
  settings: z.object({
    gradientColor1: z.string().optional(),
    gradientColor2: z.string().optional(),
    gradientDirection: z.string().optional(),
    solidColor1: z.string().optional(),
    solidColor2: z.string().optional(),
    solidPattern: z.string().optional(),
    visualStyleDescriptor: z.string().optional(),
  }).optional(),
});

export type GenerateImageRequest = z.infer<typeof generateImageRequestSchema>;

export const generateImageResponseSchema = z.object({
  id: z.number(),
  imageUrl: z.string(),
  title: z.string(),
  style: z.string(),
});

export type GenerateImageResponse = z.infer<typeof generateImageResponseSchema>;

// Animation request/response types
export const animateCoverRequestSchema = z.object({
  imageUrl: z.string().url(),
  eventType: z.string().optional(),
  title: z.string().optional(),
});

export type AnimateCoverRequest = z.infer<typeof animateCoverRequestSchema>;

export const animateCoverResponseSchema = z.object({
  success: z.boolean(),
  videoUrl: z.string().optional(),
  taskId: z.string().optional(),
  analysisPrompt: z.string().optional(),
  error: z.string().optional(),
});

export type AnimateCoverResponse = z.infer<typeof animateCoverResponseSchema>;

// Title generation request/response types
export const generateTitleRequestSchema = z.object({
  eventType: z.string().min(1),
});

export type GenerateTitleRequest = z.infer<typeof generateTitleRequestSchema>;

export const generateTitleResponseSchema = z.object({
  title: z.string(),
});

export type GenerateTitleResponse = z.infer<typeof generateTitleResponseSchema>;

// Event seed types for hero masonry cards
export const eventSeedSchema = z.object({
  id: z.number(),
  eventType: z.string(),
  title: z.string(),
  date: z.string(),
  location: z.string(),
});

export type EventSeed = z.infer<typeof eventSeedSchema>;

export const eventSeedsResponseSchema = z.object({
  seeds: z.array(eventSeedSchema),
  cached: z.boolean(),
});

export type EventSeedsResponse = z.infer<typeof eventSeedsResponseSchema>;
