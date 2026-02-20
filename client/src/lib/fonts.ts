export interface FontOption {
  id: string;
  name: string;
  googleUrl: string;
  fallbackStack: string;
  category: 'sans-serif' | 'serif' | 'display';
  weight: number;
  sampleText?: string;
}

export const fontCatalog: FontOption[] = [
  {
    id: 'founders-grotesk',
    name: 'Founders Grotesk',
    googleUrl: '', // Already loaded locally
    fallbackStack: 'system-ui, -apple-system, sans-serif',
    category: 'sans-serif',
    weight: 700,
  },
  {
    id: 'bebas-neue',
    name: 'Bebas Neue',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap',
    fallbackStack: 'Impact, sans-serif',
    category: 'display',
    weight: 400,
  },
  {
    id: 'playfair-display',
    name: 'Playfair Display',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap',
    fallbackStack: 'Georgia, serif',
    category: 'serif',
    weight: 700,
  },
  {
    id: 'space-grotesk',
    name: 'Space Grotesk',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap',
    fallbackStack: 'system-ui, sans-serif',
    category: 'sans-serif',
    weight: 700,
  },
  {
    id: 'oswald',
    name: 'Oswald',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&display=swap',
    fallbackStack: 'Impact, sans-serif',
    category: 'display',
    weight: 700,
  },
  {
    id: 'inter',
    name: 'Inter',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@500;700&display=swap',
    fallbackStack: 'system-ui, -apple-system, sans-serif',
    category: 'sans-serif',
    weight: 700,
  },
  {
    id: 'dm-serif-display',
    name: 'DM Serif Display',
    googleUrl: 'https://fonts.googleapis.com/css2?family=DM+Serif+Display&display=swap',
    fallbackStack: 'Georgia, serif',
    category: 'serif',
    weight: 400,
  },
  {
    id: 'archivo-black',
    name: 'Archivo Black',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Archivo+Black&display=swap',
    fallbackStack: 'Impact, sans-serif',
    category: 'display',
    weight: 400,
  },
];

// Cache for loaded fonts
const loadedFonts = new Set<string>();
const loadingPromises = new Map<string, Promise<void>>();

export function getFontById(id: string): FontOption | undefined {
  return fontCatalog.find(font => font.id === id);
}

export function getFontFamily(fontId: string): string {
  const font = getFontById(fontId);
  if (!font) return 'Founders Grotesk, system-ui, sans-serif';
  
  if (font.id === 'founders-grotesk') {
    return `"Founders Grotesk", ${font.fallbackStack}`;
  }
  
  return `"${font.name}", ${font.fallbackStack}`;
}

export async function loadFont(fontId: string): Promise<void> {
  const font = getFontById(fontId);
  if (!font || font.id === 'founders-grotesk') {
    return; // Already loaded or no URL
  }
  
  if (loadedFonts.has(fontId)) {
    return; // Already loaded
  }
  
  if (loadingPromises.has(fontId)) {
    return loadingPromises.get(fontId); // Already loading
  }
  
  const loadPromise = new Promise<void>((resolve, reject) => {
    // Check if link already exists
    const existingLink = document.querySelector(`link[data-font-id="${fontId}"]`);
    if (existingLink) {
      loadedFonts.add(fontId);
      resolve();
      return;
    }
    
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = font.googleUrl;
    link.dataset.fontId = fontId;
    
    link.onload = () => {
      loadedFonts.add(fontId);
      loadingPromises.delete(fontId);
      // Wait a bit for the font to be ready
      setTimeout(resolve, 100);
    };
    
    link.onerror = () => {
      loadingPromises.delete(fontId);
      reject(new Error(`Failed to load font: ${font.name}`));
    };
    
    document.head.appendChild(link);
  });
  
  loadingPromises.set(fontId, loadPromise);
  return loadPromise;
}

export async function ensureFontsReady(fontIds: string[]): Promise<void> {
  await Promise.all(fontIds.map(loadFont));
  
  // Additional check using document.fonts API
  if ('fonts' in document) {
    const fontPromises = fontIds
      .map(getFontById)
      .filter((f): f is FontOption => f !== undefined && f.id !== 'founders-grotesk')
      .map(font => document.fonts.load(`${font.weight} 16px "${font.name}"`));
    
    await Promise.all(fontPromises);
  }
}

export function isFontLoaded(fontId: string): boolean {
  if (fontId === 'founders-grotesk') return true;
  return loadedFonts.has(fontId);
}
