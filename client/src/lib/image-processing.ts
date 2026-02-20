// Image processing utilities for text removal and color analysis

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number; // 0-360
  s: number; // 0-100
  l: number; // 0-100
}

export interface ColorAnalysisResult {
  dominantColors: string[]; // Hex colors sampled from image
  textRegionLuminance: number; // Average luminance of top/bottom regions (0-1)
  textRegionTemperature: 'warm' | 'cool' | 'neutral';
  recommendedTextColor: string; // Best color for text based on contrast
}

/**
 * Convert RGB to Hex
 */
export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = Math.round(x).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

/**
 * Convert Hex to RGB
 */
export function hexToRgb(hex: string): RGB {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
}

/**
 * Convert HSL to RGB
 */
export function hslToRgb(h: number, s: number, l: number): RGB {
  h = h / 360;
  s = s / 100;
  l = l / 100;

  let r, g, b;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}

/**
 * Convert RGB to HSL
 */
export function rgbToHsl(r: number, g: number, b: number): HSL {
  r /= 255;
  g /= 255;
  b /= 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

/**
 * Calculate relative luminance (WCAG formula)
 */
export function getRelativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Calculate contrast ratio between two colors (WCAG)
 */
export function getContrastRatio(color1: RGB, color2: RGB): number {
  const lum1 = getRelativeLuminance(color1.r, color1.g, color1.b);
  const lum2 = getRelativeLuminance(color2.r, color2.g, color2.b);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Determine if a color is warm or cool based on hue
 */
export function getColorTemperature(hue: number): 'warm' | 'cool' | 'neutral' {
  // Warm: reds, oranges, yellows (0-60, 300-360)
  // Cool: greens, blues, purples (120-270)
  // Neutral: transitional zones
  if ((hue >= 0 && hue <= 60) || (hue >= 300 && hue <= 360)) {
    return 'warm';
  } else if (hue >= 120 && hue <= 270) {
    return 'cool';
  }
  return 'neutral';
}

/**
 * Calculate saturation contrast score (0-1)
 */
export function getSaturationContrast(sat1: number, sat2: number): number {
  return Math.abs(sat1 - sat2) / 100;
}

/**
 * Generate a complementary color (180° hue shift) and adjust lightness to meet contrast target
 * This creates intentional color tension that looks designed rather than random
 */
export function generateComplementaryColor(dominantColor: RGB, bgColor: RGB, targetContrast: number = 4.5): string {
  const hsl = rgbToHsl(dominantColor.r, dominantColor.g, dominantColor.b);
  
  // Shift hue by 180° to get complementary color
  const complementaryHue = (hsl.h + 180) % 360;
  
  // Keep saturation vibrant (at least 40% for visual interest)
  const saturation = Math.max(hsl.s, 40);
  
  // Try different lightness values to find one that meets contrast target
  // Start from the extremes and work toward middle for best contrast
  const bgLuminance = getRelativeLuminance(bgColor.r, bgColor.g, bgColor.b);
  
  // If background is dark, start with light text; if light, start with dark text
  const lightnessValues = bgLuminance < 0.5 
    ? [85, 90, 80, 95, 75, 70, 65] // Light options for dark backgrounds
    : [15, 10, 20, 25, 30, 35, 40]; // Dark options for light backgrounds
  
  for (const lightness of lightnessValues) {
    const rgb = hslToRgb(complementaryHue, saturation, lightness);
    const contrast = getContrastRatio(bgColor, rgb);
    
    if (contrast >= targetContrast) {
      return rgbToHex(rgb.r, rgb.g, rgb.b);
    }
  }
  
  // If no lightness value meets the target, return the best attempt
  // (first value in the array which should have highest contrast potential)
  const fallbackLightness = lightnessValues[0];
  const fallbackRgb = hslToRgb(complementaryHue, saturation, fallbackLightness);
  return rgbToHex(fallbackRgb.r, fallbackRgb.g, fallbackRgb.b);
}

/**
 * Calculate temperature contrast score (0-1)
 */
export function getTemperatureContrast(temp1: 'warm' | 'cool' | 'neutral', temp2: 'warm' | 'cool' | 'neutral'): number {
  if ((temp1 === 'warm' && temp2 === 'cool') || (temp1 === 'cool' && temp2 === 'warm')) {
    return 1;
  }
  if (temp1 === 'neutral' || temp2 === 'neutral') {
    return 0.5;
  }
  return 0;
}

/**
 * Calculate composite contrast score based on design system philosophy
 * Weights: Lightness (primary), Saturation, Temperature
 */
export function calculateContrastScore(bgColor: RGB, textColor: RGB): number {
  const bgHsl = rgbToHsl(bgColor.r, bgColor.g, bgColor.b);
  const textHsl = rgbToHsl(textColor.r, textColor.g, textColor.b);
  
  // 1. Lightness contrast (WCAG ratio) - weighted heavily
  const contrastRatio = getContrastRatio(bgColor, textColor);
  const lightnessScore = Math.min(contrastRatio / 7, 1); // 7:1 is AAA standard
  
  // 2. Saturation contrast
  const saturationScore = getSaturationContrast(bgHsl.s, textHsl.s);
  
  // 3. Temperature contrast  
  const bgTemp = getColorTemperature(bgHsl.h);
  const textTemp = getColorTemperature(textHsl.h);
  const temperatureScore = getTemperatureContrast(bgTemp, textTemp);
  
  // Weighted combination: Lightness is most important (4.5:1 min target)
  return (lightnessScore * 0.6) + (saturationScore * 0.2) + (temperatureScore * 0.2);
}

/**
 * Extract prominent colors from image using canvas sampling
 */
export async function extractColorsFromImage(imageUrl: string): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(['#FFFFFF', '#000000']);
        return;
      }
      
      // Sample at reduced resolution for performance
      const sampleSize = 100;
      canvas.width = sampleSize;
      canvas.height = sampleSize;
      ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
      
      const imageData = ctx.getImageData(0, 0, sampleSize, sampleSize);
      const pixels = imageData.data;
      
      // Collect colors with finer quantization (16-step = ~4096 color buckets)
      // This preserves more accent colors that might work well as text
      const colorMap = new Map<string, number>();
      // Clamp to 0-255 to prevent invalid hex codes, use 16-step for finer granularity
      const quantize = (v: number) => Math.min(255, Math.max(0, Math.round(v / 16) * 16));
      
      for (let i = 0; i < pixels.length; i += 4) {
        const r = quantize(pixels[i]);
        const g = quantize(pixels[i + 1]);
        const b = quantize(pixels[i + 2]);
        const key = `${r},${g},${b}`;
        colorMap.set(key, (colorMap.get(key) || 0) + 1);
      }
      
      // Sort by frequency and get top 20 colors (increased from 8)
      // More colors = better chance of finding a good accent for text
      const sortedColors = Array.from(colorMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([key]) => {
          const [r, g, b] = key.split(',').map(Number);
          return rgbToHex(r, g, b);
        });
      
      resolve(sortedColors.length > 0 ? sortedColors : ['#FFFFFF', '#000000']);
    };
    
    img.onerror = () => {
      resolve(['#FFFFFF', '#000000']);
    };
    
    img.src = imageUrl;
  });
}

/**
 * Analyze text regions (top and bottom 20% where title/venue appear)
 */
export async function analyzeTextRegions(imageUrl: string): Promise<{ avgColor: RGB; luminance: number; temperature: 'warm' | 'cool' | 'neutral' }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ avgColor: { r: 128, g: 128, b: 128 }, luminance: 0.5, temperature: 'neutral' });
        return;
      }
      
      const w = 100;
      const h = 100;
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      
      // Sample top 25% and bottom 25% (where text overlays appear)
      const topData = ctx.getImageData(0, 0, w, Math.floor(h * 0.25));
      const bottomData = ctx.getImageData(0, Math.floor(h * 0.75), w, Math.floor(h * 0.25));
      
      let totalR = 0, totalG = 0, totalB = 0, count = 0;
      
      const processPixels = (data: ImageData) => {
        for (let i = 0; i < data.data.length; i += 4) {
          totalR += data.data[i];
          totalG += data.data[i + 1];
          totalB += data.data[i + 2];
          count++;
        }
      };
      
      processPixels(topData);
      processPixels(bottomData);
      
      const avgR = totalR / count;
      const avgG = totalG / count;
      const avgB = totalB / count;
      
      const luminance = getRelativeLuminance(avgR, avgG, avgB);
      const hsl = rgbToHsl(avgR, avgG, avgB);
      const temperature = getColorTemperature(hsl.h);
      
      resolve({
        avgColor: { r: avgR, g: avgG, b: avgB },
        luminance,
        temperature
      });
    };
    
    img.onerror = () => {
      resolve({ avgColor: { r: 128, g: 128, b: 128 }, luminance: 0.5, temperature: 'neutral' });
    };
    
    img.src = imageUrl;
  });
}

/**
 * Pick the best text color from sampled colors based on contrast with background
 * Follows the design system's contrast philosophy:
 * - Lightness contrast (4.5:1 minimum target)
 * - Saturation contrast (vibrant vs muted)
 * - Temperature contrast (warm vs cool)
 * 
 * If no sampled color has sufficient contrast, generates a complementary color
 * from the dominant image color rather than falling back to pure white/black.
 */
export async function pickBestTextColor(imageUrl: string): Promise<string> {
  const [sampledColors, textRegion] = await Promise.all([
    extractColorsFromImage(imageUrl),
    analyzeTextRegions(imageUrl)
  ]);
  
  const bgColor = textRegion.avgColor;
  
  // Score each sampled color
  let bestColor = '#FFFFFF';
  let bestScore = 0;
  let bestContrastRatio = 0;
  
  // Track the most saturated color for complementary generation
  // (more likely to be an interesting accent than the most frequent color)
  let mostSaturatedColor: RGB = bgColor;
  let highestSaturation = 0;
  
  for (const hexColor of sampledColors) {
    const rgb = hexToRgb(hexColor);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    
    // Track the most vibrant/saturated color for complementary fallback
    if (hsl.s > highestSaturation) {
      highestSaturation = hsl.s;
      mostSaturatedColor = rgb;
    }
  }
  
  for (const hexColor of sampledColors) {
    const rgb = hexToRgb(hexColor);
    const score = calculateContrastScore(bgColor, rgb);
    const contrastRatio = getContrastRatio(bgColor, rgb);
    
    // Prefer colors that meet 4.5:1 minimum contrast
    const meetsMinContrast = contrastRatio >= 4.5;
    const adjustedScore = meetsMinContrast ? score + 0.3 : score;
    
    if (adjustedScore > bestScore) {
      bestScore = adjustedScore;
      bestColor = hexColor;
      bestContrastRatio = contrastRatio;
    }
  }
  
  // If no sampled color has good enough contrast, try complementary color first
  if (bestContrastRatio < 3) {
    // Generate a complementary color from the most saturated image color
    // This creates intentional color tension that feels "of the image"
    const complementaryColor = generateComplementaryColor(mostSaturatedColor, bgColor, 4.5);
    const complementaryRgb = hexToRgb(complementaryColor);
    const complementaryContrast = getContrastRatio(bgColor, complementaryRgb);
    
    // Use complementary color if it meets minimum contrast (3:1 for large text)
    if (complementaryContrast >= 3) {
      return complementaryColor;
    }
    
    // Final fallback: use white for dark backgrounds, black for light
    // (This should rarely happen since complementary generation tries many lightness values)
    bestColor = textRegion.luminance < 0.5 ? '#FFFFFF' : '#1A1A1A';
  }
  
  return bestColor;
}

export interface TextRemovalResult {
  success: boolean;
  processedImageUrl: string;
  originalImageUrl?: string;
  textRemoved: boolean;
  analysis: string;
  error?: string;
}

/**
 * Convert a File object to a data URL
 */
export function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Upload file to a temporary hosting service and get a URL
 */
export async function uploadImageToTemp(file: File): Promise<string> {
  // For now, use data URL - in production you might want to use a temp image hosting service
  const dataURL = await fileToDataURL(file);
  return dataURL;
}

/**
 * Process an image to remove embedded text using AI
 */
export async function processImageForTextRemoval(imageFile: File): Promise<TextRemovalResult> {
  try {
    // Convert file to URL that the API can access
    const imageUrl = await uploadImageToTemp(imageFile);
    
    // Call the text removal API
    const response = await fetch('/api/remove-text', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageUrl
      }),
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.statusText}`);
    }

    const result: TextRemovalResult = await response.json();
    return result;
    
  } catch (error) {
    console.error('Error processing image for text removal:', error);
    
    // Fallback: return original image
    const fallbackUrl = await uploadImageToTemp(imageFile);
    return {
      success: false,
      processedImageUrl: fallbackUrl,
      textRemoved: false,
      analysis: 'Processing failed, using original image',
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Check if a file is a valid image
 */
export function isValidImageFile(file: File): boolean {
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  return validTypes.includes(file.type);
}

/**
 * Resize image if it's too large
 */
export function resizeImageIfNeeded(file: File, maxSizeMB: number = 5): Promise<File> {
  return new Promise((resolve) => {
    if (file.size <= maxSizeMB * 1024 * 1024) {
      resolve(file);
      return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const img = new Image();

    img.onload = () => {
      // Calculate new dimensions to stay under size limit
      const ratio = Math.sqrt((maxSizeMB * 1024 * 1024) / file.size);
      canvas.width = img.width * ratio;
      canvas.height = img.height * ratio;

      // Draw resized image
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Convert back to file
      canvas.toBlob((blob) => {
        if (blob) {
          const resizedFile = new File([blob], file.name, {
            type: file.type,
            lastModified: Date.now()
          });
          resolve(resizedFile);
        } else {
          resolve(file);
        }
      }, file.type, 0.8);
    };

    img.src = URL.createObjectURL(file);
  });
}