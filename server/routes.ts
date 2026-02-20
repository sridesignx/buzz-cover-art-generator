import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateImageRequestSchema, type GenerateImageRequest, type GenerateImageResponse, animateCoverRequestSchema, type AnimateCoverResponse, generateTitleRequestSchema, type GenerateTitleResponse, type EventSeed, type EventSeedsResponse, eventSeedSchema } from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";
import RunwayML from "@runwayml/sdk";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_KEY || ""
});

const runway = new RunwayML({
  apiKey: process.env.RUNWAY_API_KEY || ""
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Unsplash API search endpoint
  app.get("/api/unsplash/search", async (req, res) => {
    try {
      const query = req.query.query as string;
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.per_page as string) || 20;
      
      if (!query) {
        return res.status(400).json({ error: "Query parameter is required" });
      }
      
      const accessKey = process.env.UNSPLASH_ACCESS_KEY;
      if (!accessKey) {
        return res.status(500).json({ error: "Unsplash API key not configured" });
      }
      
      const response = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}&orientation=squarish`,
        {
          headers: {
            'Authorization': `Client-ID ${accessKey}`
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`Unsplash API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Return simplified photo data with width/height for aspect ratio sorting
      const photos = data.results.map((photo: any) => ({
        id: photo.id,
        urls: {
          thumb: photo.urls.thumb,
          small: photo.urls.small,
          regular: photo.urls.regular,
          full: photo.urls.full,
        },
        width: photo.width,
        height: photo.height,
        alt: photo.alt_description || photo.description || "Unsplash photo",
        photographer: {
          name: photo.user.name,
          username: photo.user.username,
          link: photo.user.links.html,
        },
        downloadLocation: photo.links.download_location,
      }));
      
      res.json({
        photos,
        total: data.total,
        totalPages: data.total_pages,
      });
    } catch (error) {
      console.error("Unsplash search failed:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to search Unsplash"
      });
    }
  });
  
  // Track Unsplash download (required by their API guidelines)
  app.post("/api/unsplash/track-download", async (req, res) => {
    try {
      const { downloadLocation } = req.body;
      
      if (!downloadLocation) {
        return res.status(400).json({ error: "Download location is required" });
      }
      
      const accessKey = process.env.UNSPLASH_ACCESS_KEY;
      if (!accessKey) {
        return res.status(500).json({ error: "Unsplash API key not configured" });
      }
      
      // Trigger download tracking as required by Unsplash API
      await fetch(downloadLocation, {
        headers: {
          'Authorization': `Client-ID ${accessKey}`
        }
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Unsplash download tracking failed:", error);
      res.status(500).json({ error: "Failed to track download" });
    }
  });

  // Simple health check
  app.get("/api/health", (req, res) => {
    console.log("Health check endpoint hit");
    res.json({ 
      status: "ok", 
      message: "API is working",
      hasOpenAiKey: !!process.env.OPENAI_API_KEY,
      keyPrefix: process.env.OPENAI_API_KEY?.substring(0, 7)
    });
  });
  
  // Test OpenAI connection
  app.get("/api/test-openai", async (req, res) => {
    try {
      console.log("Testing OpenAI connection...");
      console.log("API Key exists:", !!process.env.OPENAI_API_KEY);
      console.log("API Key prefix:", process.env.OPENAI_API_KEY?.substring(0, 7));
      
      // Simple test call to OpenAI
      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: "A simple red circle on white background",
        n: 1,
        size: "1024x1024",
        quality: "standard",
      });
      
      res.json({ 
        success: true, 
        imageUrl: response.data?.[0]?.url,
        message: "OpenAI connection working"
      });
    } catch (error) {
      console.error("OpenAI test failed:", error);
      res.status(500).json({ 
        success: false,
        message: error instanceof Error ? error.message : "OpenAI connection failed"
      });
    }
  });

  // Generate catchy event title using AI
  app.post("/api/generate-title", async (req, res) => {
    try {
      const validatedData = generateTitleRequestSchema.parse(req.body);
      const { eventType } = validatedData;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are a creative copywriter who specializes in writing catchy, memorable event titles. Generate titles that are energetic, punchy, and capture attention. Avoid clichés. Keep titles under 8 words. Return ONLY the title text, nothing else."
          },
          {
            role: "user",
            content: `Generate one catchy event title for a ${eventType}. Be creative and memorable.`
          }
        ],
        temperature: 0.9,
        max_tokens: 50,
      });

      const title = response.choices[0]?.message?.content?.trim() || "Untitled Event";
      
      const result: GenerateTitleResponse = { title };
      res.json(result);
    } catch (error) {
      console.error("Title generation failed:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to generate title"
      });
    }
  });

  // Get cached event seeds for hero masonry cards (one-time OpenAI generation)
  app.get("/api/event-seeds", async (req, res) => {
    try {
      // Check if seeds are already cached
      const cachedSeeds = storage.getEventSeeds();
      if (cachedSeeds && cachedSeeds.length > 0) {
        const result: EventSeedsResponse = { seeds: cachedSeeds, cached: true };
        return res.json(result);
      }

      // Generate 20 unique events using OpenAI
      const eventTypes = [
        "Music Festival", "Art Exhibition", "Tech Conference", "Comedy Night",
        "Jazz Concert", "Food Festival", "Film Premiere", "Dance Party",
        "Wellness Retreat", "Poetry Slam", "DJ Set", "Classical Concert",
        "Hip Hop Show", "Electronic Music", "Rock Concert", "Indie Show",
        "Gallery Opening", "Theatre Performance", "Stand-up Comedy", "Club Night"
      ];

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are an event naming specialist. Generate creative, trendy event data. Return a JSON object with an "events" key containing an array of exactly 20 event objects. Each event must have:
- eventType: the type of event
- title: a catchy, memorable title between 3-6 words. Examples: "The Great Escape", "Sound and Fury", "A Night Under the Stars", "Where the Wild Things Dance", "Into the Void", "Beyond the Horizon". Mix different lengths within this range.
- date: format "Month DD" (use dates from March-December 2025)
- location: a cool venue/location name

Example format:
{"events":[{"eventType":"Music Festival","title":"Into the Neon Night","date":"March 15","location":"Warehouse District"},{"eventType":"Art Exhibition","title":"Between Light and Shadow","date":"April 22","location":"The Gallery"},{"eventType":"Dance Party","title":"Where the Beat Drops","date":"May 10","location":"Club Nova"}]}`
          },
          {
            role: "user",
            content: `Generate exactly 20 events for these types: ${eventTypes.join(", ")}`
          }
        ],
        temperature: 0.9,
        max_tokens: 3000,
        response_format: { type: "json_object" }
      });

      const content = response.choices[0]?.message?.content || "{}";
      console.log("OpenAI event seeds response:", content.substring(0, 500));
      
      let parsed: Record<string, unknown> = {};
      
      try {
        parsed = JSON.parse(content);
      } catch (parseError) {
        console.error("Failed to parse OpenAI response:", content);
        throw new Error("Invalid JSON response from OpenAI");
      }

      // Handle various response formats: { events: [...] }, { data: [...] }, or any array property
      let rawEvents: unknown[] = [];
      if (Array.isArray(parsed)) {
        rawEvents = parsed;
      } else {
        // Find the first array property in the response
        for (const key of Object.keys(parsed)) {
          if (Array.isArray(parsed[key])) {
            rawEvents = parsed[key] as unknown[];
            break;
          }
        }
      }
      
      console.log(`Found ${rawEvents.length} raw events in response`);
      
      // Validate and transform to EventSeed format
      const seeds: EventSeed[] = (rawEvents as unknown[]).map((event: unknown, index: number) => {
        const e = event as Record<string, unknown>;
        return {
          id: index,
          eventType: String(e.eventType || e.event_type || eventTypes[index] || "Event"),
          title: String(e.title || e.name || "Untitled"),
          date: String(e.date || "TBA"),
          location: String(e.location || e.venue || "TBA"),
        };
      }).slice(0, 20);

      // Cache the seeds
      storage.setEventSeeds(seeds);
      console.log(`Generated and cached ${seeds.length} event seeds`);

      const result: EventSeedsResponse = { seeds, cached: false };
      res.json(result);
    } catch (error) {
      console.error("Event seeds generation failed:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to generate event seeds"
      });
    }
  });
  
  // Generate cover image using AI
  app.post("/api/generate-cover", async (req, res) => {
    try {
      console.log("Received generate-cover request:", req.body);
      
      const validatedData = generateImageRequestSchema.parse(req.body);
      const { title, style, settings, eventType } = validatedData;

      // Generate AI prompt based on style and settings
      let prompt = "";
      const styleDescriptor = settings?.visualStyleDescriptor || "";
      const eventTypeText = eventType || "music event";
      
      if (style === "photographic") {
        prompt = `A candid, documentary-style photograph of a ${eventTypeText}, captured with a lo-fi aesthetic. The image should feel emotionally raw and intimate — a tight crop on 1–3 people mid-laugh, mid-song, or mid-dance. Focus on expressive faces, hands, and small human interactions. Use direct flash or harsh sunlight for strong contrast and texture. Embrace imperfections: visible grain, slight motion blur, sweat, and off-center framing. Include tactile details like drinks, cables, or stage gear in the foreground. The setting should feel real and immersive, like you're in the moment with them. Style: 35mm film, early 2000s digicam, zine-inspired photography. Prioritize diversity and realism.`;
        if (styleDescriptor) {
          prompt += ` Additional style requirements: ${styleDescriptor}`;
        }
      } else if (style === "gradient") {
        const color1 = settings?.gradientColor1 || "#FF6B6B";
        const color2 = settings?.gradientColor2 || "#4ECDC4";
        const direction = settings?.gradientDirection || "diagonal";
        prompt = `Create an abstract gradient background with smooth color transitions from ${color1} to ${color2} in a ${direction} direction. Modern, clean, minimalist design with smooth color blending and subtle texture.`;
        if (styleDescriptor) {
          prompt += ` Additional style requirements: ${styleDescriptor}`;
        }
      } else if (style === "solid") {
        const color1 = settings?.solidColor1 || "#2C3E50";
        const color2 = settings?.solidColor2 || "#E74C3C";
        const pattern = settings?.solidPattern || "solid";
        prompt = `Create a ${pattern} design using colors ${color1} and ${color2}. Modern, clean aesthetic with geometric elements and professional appearance.`;
        if (styleDescriptor) {
          prompt += ` Additional style requirements: ${styleDescriptor}`;
        }
      }

      console.log("Generated prompt:", prompt);
      console.log("Making OpenAI API call...");

      // Generate image using DALL-E
      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: prompt,
        n: 1,
        size: "1024x1024",
        quality: "standard",
      });

      console.log("OpenAI response received:", response.data);

      const imageUrl = response.data?.[0]?.url;
      
      if (!imageUrl) {
        throw new Error("Failed to generate image - no URL returned");
      }

      console.log("Generated image URL:", imageUrl);

      // Store the generated image
      const coverImage = await storage.createCoverImage({
        title,
        style,
        imageUrl,
        prompt,
        settings: settings || null,
      });

      console.log("Stored cover image:", coverImage);

      const responseData: GenerateImageResponse = {
        id: coverImage.id,
        imageUrl: coverImage.imageUrl,
        title: coverImage.title,
        style: coverImage.style,
      };

      res.json(responseData);
    } catch (error) {
      console.error("Error generating cover:", error);
      
      // More detailed error logging
      if (error instanceof Error) {
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
      }
      
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate cover image" 
      });
    }
  });

  // Get all cover images
  app.get("/api/covers", async (req, res) => {
    try {
      const covers = await storage.getCoverImages();
      res.json(covers);
    } catch (error) {
      console.error("Error fetching covers:", error);
      res.status(500).json({ message: "Failed to fetch covers" });
    }
  });

  // Get specific cover image
  app.get("/api/covers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const cover = await storage.getCoverImage(id);
      
      if (!cover) {
        return res.status(404).json({ message: "Cover not found" });
      }
      
      res.json(cover);
    } catch (error) {
      console.error("Error fetching cover:", error);
      res.status(500).json({ message: "Failed to fetch cover" });
    }
  });

  // Remove text from uploaded images using AI
  app.post("/api/remove-text", async (req, res) => {
    try {
      console.log("Received text removal request");
      
      const { imageUrl, customPrompt } = req.body;
      if (!imageUrl) {
        return res.status(400).json({ message: "Missing image URL" });
      }

      console.log("Analyzing image for text, URL length:", imageUrl.length);

      // Handle data URLs by extracting base64 content
      let processedImageUrl = imageUrl;
      if (imageUrl.startsWith('data:')) {
        // For data URLs, use them directly - OpenAI Vision API supports base64 data URLs
        console.log("Processing data URL for Vision API");
      } else {
        console.log("Processing regular URL for Vision API");
      }

      // First, analyze the image to detect text using Vision API
      const analysisResponse = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this image and tell me if there is any text, writing, or words visible. If text is found, describe exactly where it appears in the image and what it says. Be specific about the location (top, bottom, left, right, center, etc.) and size of the text. If no text is found, just say 'NO_TEXT_FOUND'."
              },
              {
                type: "image_url",
                image_url: {
                  url: processedImageUrl,
                  detail: "high"
                }
              }
            ]
          }
        ],
        max_tokens: 500
      });

      const textAnalysis = analysisResponse.choices[0]?.message?.content || "";
      console.log("Text analysis result:", textAnalysis);

      if (textAnalysis.includes("NO_TEXT_FOUND")) {
        // No text found, return original image
        return res.json({
          success: true,
          processedImageUrl: imageUrl,
          textRemoved: false,
          analysis: "No text detected in the image"
        });
      }

      // Text was found, create a new image without text using DALL-E 3
      const defaultPrompt = `Based on the analysis: "${textAnalysis}", create a similar image with the same composition, colors, style, and aesthetic, but completely remove all text, words, letters, and writing. Keep all other elements exactly the same - same objects, people, background, lighting, and visual style. The image should look natural and complete without any text elements.`;
      
      const regenerationPrompt = customPrompt || defaultPrompt;

      console.log("Creating text-removed version with prompt:", regenerationPrompt);

      // Use DALL-E 3 to generate a new image without text
      const generationResponse = await openai.images.generate({
        model: "dall-e-3",
        prompt: regenerationPrompt,
        n: 1,
        size: "1024x1024",
        quality: "standard"
      });

      const generatedImageUrl = generationResponse.data?.[0]?.url;
      
      if (!generatedImageUrl) {
        throw new Error("Failed to process image - no URL returned from generation");
      }

      console.log("Text removal completed:", generatedImageUrl);

      res.json({
        success: true,
        processedImageUrl: generatedImageUrl,
        originalImageUrl: imageUrl,
        textRemoved: true,
        analysis: textAnalysis
      });

    } catch (error) {
      console.error("Error removing text from image:", error);
      
      // If text removal fails, return the original image as fallback
      const { imageUrl } = req.body;
      res.json({
        success: false,
        processedImageUrl: imageUrl, // Fallback to original
        textRemoved: false,
        error: error instanceof Error ? error.message : "Failed to remove text",
        analysis: "Text removal failed, using original image"
      });
    }
  });

  // Proxy endpoint to serve images with proper CORS headers
  app.get("/api/proxy-image", async (req, res) => {
    try {
      const imageUrl = req.query.url as string;
      if (!imageUrl) {
        return res.status(400).json({ message: "Missing image URL" });
      }

      const response = await fetch(imageUrl);
      if (!response.ok) {
        return res.status(404).json({ message: "Image not found" });
      }

      // Set appropriate headers
      res.set({
        'Content-Type': response.headers.get('content-type') || 'image/png',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*'
      });

      // Pipe the image data
      const buffer = await response.arrayBuffer();
      res.send(Buffer.from(buffer));
    } catch (error) {
      console.error("Error proxying image:", error);
      res.status(500).json({ message: "Failed to proxy image" });
    }
  });

  // Analyze cover image and generate animation instructions using GPT-4 Vision
  app.post("/api/analyze-animation", async (req, res) => {
    try {
      console.log("Received animation analysis request");
      
      const { imageUrl, eventType, title } = req.body;

      if (!imageUrl) {
        return res.status(400).json({ 
          success: false, 
          error: "Image URL is required" 
        });
      }

      console.log("Analyzing image with GPT-4 Vision to generate animation instructions");

      const analysisResponse = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this ${eventType || 'event'} cover image${title ? ` titled "${title}"` : ''} and generate CONCISE animation instructions (MAXIMUM 800 characters) for creating a subtle, loopable motion effect.

Describe in short bullet points:
- Background animation (pulse, shift, flow)
- Lighting effects (subtle changes)
- Texture movements (depth, grain)
- Camera motion (gentle pan/zoom if any)
- Elements to keep static (text, faces, logos)
- Overall mood (calm/energetic/dreamy)

Keep it brief and direct - this is for seamless looping album motion. Use short phrases, not full sentences.`
              },
              {
                type: "image_url",
                image_url: {
                  url: imageUrl,
                  detail: "high"
                }
              }
            ]
          }
        ],
        max_tokens: 300
      });

      const animationInstructions = analysisResponse.choices[0]?.message?.content || "";
      console.log("Generated animation instructions:", animationInstructions);

      if (!animationInstructions) {
        throw new Error("Failed to generate animation instructions");
      }

      res.json({
        success: true,
        animationInstructions
      });

    } catch (error) {
      console.error("Error analyzing animation:", error);
      res.status(500).json({ 
        success: false,
        error: error instanceof Error ? error.message : "Failed to analyze image for animation"
      });
    }
  });

  // Animate cover image using Runway Gen-4
  app.post("/api/animate-cover", async (req, res) => {
    try {
      console.log("Received animation request");
      
      const validatedData = animateCoverRequestSchema.parse(req.body);
      const { imageUrl, eventType, title, customPrompt } = validatedData as any;

      let intermediatePrompt: string;

      if (customPrompt) {
        // Use custom prompt if provided
        console.log("Using custom animation prompt");
        intermediatePrompt = customPrompt;
      } else {
        // Generate prompt automatically using GPT-4 Vision
        console.log("Step 1: Analyzing image with GPT-4 Vision to generate intermediate prompt");

        const analysisResponse = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Analyze this ${eventType || 'event'} cover image${title ? ` titled "${title}"` : ''} and generate CONCISE animation instructions (MAXIMUM 800 characters) for creating a subtle, loopable motion effect.

Describe in short bullet points:
- Background animation (pulse, shift, flow)
- Lighting effects (subtle changes)
- Texture movements (depth, grain)
- Camera motion (gentle pan/zoom if any)
- Elements to keep static (text, faces, logos)
- Overall mood (calm/energetic/dreamy)

Keep it brief and direct - this is for seamless looping album motion. Use short phrases, not full sentences.`
                },
                {
                  type: "image_url",
                  image_url: {
                    url: imageUrl,
                    detail: "high"
                  }
                }
              ]
            }
          ],
          max_tokens: 300
        });

        intermediatePrompt = analysisResponse.choices[0]?.message?.content || "";
        console.log("Generated intermediate prompt:", intermediatePrompt);

        if (!intermediatePrompt) {
          throw new Error("Failed to generate animation instructions");
        }
      }

      // Ensure prompt is under 1000 character limit for Runway API
      if (intermediatePrompt.length > 1000) {
        console.log(`Prompt too long (${intermediatePrompt.length} chars), truncating to 1000 chars`);
        intermediatePrompt = intermediatePrompt.substring(0, 997) + "...";
      }

      console.log("Step 2: Sending to Runway Gen-4 for video generation");
      console.log("Final prompt length:", intermediatePrompt.length);

      // Step 2: Use Runway Gen-4 to create the animated video
      const taskResponse = await runway.imageToVideo.create({
        model: 'gen4_turbo',
        promptImage: imageUrl,
        promptText: intermediatePrompt,
        ratio: '960:960', // Square format for album covers (1:1 aspect ratio)
        duration: 5 // 5 seconds for a loopable video
      });

      console.log("Runway task created:", taskResponse.id);

      // Step 3: Poll for completion (with timeout)
      const maxAttempts = 60; // 60 attempts * 2 seconds = 2 minutes max
      let attempts = 0;
      let taskStatus = await runway.tasks.retrieve(taskResponse.id);

      while (taskStatus.status === 'PENDING' || taskStatus.status === 'RUNNING' || taskStatus.status === 'THROTTLED') {
        if (attempts >= maxAttempts) {
          throw new Error("Video generation timed out");
        }

        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
        taskStatus = await runway.tasks.retrieve(taskResponse.id);
        attempts++;
        
        console.log(`Polling attempt ${attempts}: Status = ${taskStatus.status}${taskStatus.progress ? `, Progress: ${(taskStatus.progress * 100).toFixed(0)}%` : ''}`);
      }

      if (taskStatus.status === 'FAILED') {
        const errorMsg = taskStatus.failure || taskStatus.failureCode || "Unknown error";
        throw new Error(`Video generation failed: ${errorMsg}`);
      }

      if (taskStatus.status === 'CANCELLED') {
        throw new Error("Video generation was cancelled");
      }

      if (taskStatus.status !== 'SUCCEEDED' || !taskStatus.output || taskStatus.output.length === 0) {
        throw new Error("Video generation did not produce output");
      }

      const videoUrl = taskStatus.output[0];
      console.log("Animation completed successfully:", videoUrl);

      const responseData: AnimateCoverResponse = {
        success: true,
        videoUrl,
        taskId: taskResponse.id,
        analysisPrompt: intermediatePrompt
      };

      res.json(responseData);

    } catch (error) {
      console.error("Error animating cover:", error);
      
      const responseData: AnimateCoverResponse = {
        success: false,
        error: error instanceof Error ? error.message : "Failed to animate cover"
      };
      
      res.status(500).json(responseData);
    }
  });

  // Save cover for sharing - returns a shareable URL
  app.post("/api/share-cover", async (req, res) => {
    try {
      const { title, eventDate, eventTime, eventVenue, additionalInfo, imageData } = req.body;
      
      if (!imageData) {
        return res.status(400).json({ error: "Image data is required" });
      }
      
      // Generate a short unique ID
      const id = Math.random().toString(36).substring(2, 10);
      
      await storage.createSharedCover({
        id,
        title: title || "My Event",
        eventDate: eventDate || null,
        eventTime: eventTime || null,
        eventVenue: eventVenue || null,
        additionalInfo: additionalInfo || null,
        imageData,
        createdAt: new Date().toISOString(),
      });
      
      res.json({ 
        success: true, 
        shareId: id,
        shareUrl: `/share/${id}`
      });
    } catch (error) {
      console.error("Error saving shared cover:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to save cover" 
      });
    }
  });

  // Get shared cover data
  app.get("/api/share/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const cover = await storage.getSharedCover(id);
      
      if (!cover) {
        return res.status(404).json({ error: "Cover not found" });
      }
      
      res.json(cover);
    } catch (error) {
      console.error("Error retrieving shared cover:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to retrieve cover" 
      });
    }
  });

  // Serve shareable page with OG meta tags (for social media crawlers)
  app.get("/share/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const cover = await storage.getSharedCover(id);
      
      if (!cover) {
        return res.redirect('/');
      }
      
      // Build description from event info
      const parts: string[] = [];
      if (cover.eventDate) parts.push(cover.eventDate);
      if (cover.eventTime) parts.push(cover.eventTime);
      if (cover.eventVenue) parts.push(`at ${cover.eventVenue}`);
      let description = parts.length > 0 ? parts.join(' ') : '';
      if (cover.additionalInfo) {
        description += (description ? ' - ' : '') + cover.additionalInfo.slice(0, 150);
      }
      if (!description) description = 'Check out this event!';
      
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const imageUrl = `${baseUrl}/api/share/${id}/image`;
      const pageUrl = `${baseUrl}/share/${id}`;
      
      // Serve HTML with OG meta tags
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${cover.title}</title>
  <meta name="description" content="${description.replace(/"/g, '&quot;')}">
  
  <!-- Open Graph -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${pageUrl}">
  <meta property="og:title" content="${cover.title.replace(/"/g, '&quot;')}">
  <meta property="og:description" content="${description.replace(/"/g, '&quot;')}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:image:width" content="1024">
  <meta property="og:image:height" content="1024">
  
  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${cover.title.replace(/"/g, '&quot;')}">
  <meta name="twitter:description" content="${description.replace(/"/g, '&quot;')}">
  <meta name="twitter:image" content="${imageUrl}">
  
  <script>window.location.href = '/';</script>
</head>
<body>
  <p>Redirecting...</p>
</body>
</html>`;
      
      res.set('Content-Type', 'text/html');
      res.send(html);
    } catch (error) {
      console.error("Error serving share page:", error);
      res.redirect('/');
    }
  });

  // Serve the shared cover image directly (for OG tags)
  app.get("/api/share/:id/image", async (req, res) => {
    try {
      const { id } = req.params;
      const cover = await storage.getSharedCover(id);
      
      if (!cover) {
        return res.status(404).send("Not found");
      }
      
      // Convert base64 to buffer and send as image
      const base64Data = cover.imageData.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      
      res.set({
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=31536000',
      });
      res.send(buffer);
    } catch (error) {
      console.error("Error serving shared cover image:", error);
      res.status(500).send("Error");
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
