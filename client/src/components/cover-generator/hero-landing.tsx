import { useRef, useEffect, useState, useLayoutEffect, useCallback, useMemo } from "react";
import { motion, useScroll, useTransform, useMotionValueEvent, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { SlidersHorizontal, ArrowDownToLine, ArrowUpFromLine, PartyPopper, MoreHorizontal, Cake, Music, Users, Mountain, Film, Heart, Mic2, Pencil, Sun, Moon, RotateCcw, FileText, type LucideIcon } from "lucide-react";

const occasionIcons: Record<string, LucideIcon> = {
  "Party": PartyPopper,
  "Birthday": Cake,
  "Festival": Music,
  "Playdate": Users,
  "Hike": Mountain,
  "Movie": Film,
  "Date": Heart,
  "Concert": Mic2,
};
import { solidColorPresets, gradientPresets } from "@/lib/style-presets";
import { occasionImages } from "@/lib/occasion-images";
import { fontCatalog, getFontFamily, ensureFontsReady } from "@/lib/fonts";
import { gsap } from "gsap";
import type { EventSeed } from "@shared/schema";

// Static event seeds - displayed immediately without API delay
// 40 seeds: 5 per occasion type (Party, Birthday, Festival, Playdate, Hike, Movie, Date, Concert)
// All titles are 3-6 words per project requirements
const STATIC_EVENT_SEEDS: EventSeed[] = [
  // Party (5)
  { id: 1, eventType: "party", title: "Neon Dreams After Dark", date: "Dec 14, 2025", location: "The Warehouse" },
  { id: 2, eventType: "party", title: "Midnight Groove All Night", date: "Jan 18, 2026", location: "Rooftop Garden" },
  { id: 3, eventType: "party", title: "House Party Vibes Only", date: "Feb 8, 2026", location: "Downtown Loft" },
  { id: 4, eventType: "party", title: "Summer Throwdown Pool Party", date: "Jun 21, 2026", location: "Skyline Terrace" },
  { id: 5, eventType: "party", title: "New Year's Eve Bash", date: "Dec 31, 2025", location: "Grand Ballroom" },
  
  // Birthday (5)
  { id: 6, eventType: "birthday", title: "Jake's 30th Birthday Bash", date: "Mar 15, 2026", location: "The Backyard" },
  { id: 7, eventType: "birthday", title: "Emma Turns Twenty-One", date: "Apr 22, 2026", location: "Coastal Venue" },
  { id: 8, eventType: "birthday", title: "Sweet Sixteen Celebration", date: "May 10, 2026", location: "Crystal Hall" },
  { id: 9, eventType: "birthday", title: "Leo's Golden Birthday Party", date: "Jul 7, 2026", location: "Garden Pavilion" },
  { id: 10, eventType: "birthday", title: "Milestone Fifty Celebration", date: "Sep 3, 2026", location: "Country Club" },
  
  // Festival (5)
  { id: 11, eventType: "festival", title: "Electric Pulse Festival", date: "Apr 5, 2026", location: "Desert Grounds" },
  { id: 12, eventType: "festival", title: "Summer Frequencies Open Air", date: "Jul 12, 2026", location: "Beach Arena" },
  { id: 13, eventType: "festival", title: "Harvest Moon Music Fest", date: "Oct 18, 2026", location: "Farmland Stage" },
  { id: 14, eventType: "festival", title: "Urban Arts & Culture", date: "Aug 23, 2026", location: "City Park" },
  { id: 15, eventType: "festival", title: "Indie Sounds Gathering", date: "May 30, 2026", location: "Forest Grove" },
  
  // Playdate (5)
  { id: 16, eventType: "playdate", title: "Kids in the Park", date: "Mar 8, 2026", location: "Sunshine Playground" },
  { id: 17, eventType: "playdate", title: "Little Explorers Adventure Day", date: "Apr 12, 2026", location: "Discovery Center" },
  { id: 18, eventType: "playdate", title: "Backyard Fun with Friends", date: "May 17, 2026", location: "The Johnson's" },
  { id: 19, eventType: "playdate", title: "Splash Pad Saturday", date: "Jun 28, 2026", location: "Community Pool" },
  { id: 20, eventType: "playdate", title: "Arts & Crafts Meetup", date: "Jul 19, 2026", location: "Creative Studio" },
  
  // Hike (5)
  { id: 21, eventType: "hike", title: "Sunrise Summit Trail Hike", date: "Mar 22, 2026", location: "Mountain Peak" },
  { id: 22, eventType: "hike", title: "Coastal Cliffs Walk", date: "Apr 26, 2026", location: "Pacific Trail" },
  { id: 23, eventType: "hike", title: "Forest Loop Adventure", date: "May 3, 2026", location: "Redwood Park" },
  { id: 24, eventType: "hike", title: "Waterfall Discovery Trek", date: "Jun 14, 2026", location: "Hidden Falls" },
  { id: 25, eventType: "hike", title: "Desert Canyon Exploration", date: "Oct 5, 2026", location: "Red Rock" },
  
  // Movie (5)
  { id: 26, eventType: "movie", title: "Outdoor Cinema Under Stars", date: "Jul 4, 2026", location: "Central Park" },
  { id: 27, eventType: "movie", title: "Horror Movie Marathon Night", date: "Oct 31, 2026", location: "Home Theater" },
  { id: 28, eventType: "movie", title: "Classic Films Double Feature", date: "Aug 9, 2026", location: "Vintage Cinema" },
  { id: 29, eventType: "movie", title: "Kids Movie Morning", date: "Dec 20, 2025", location: "Family Room" },
  { id: 30, eventType: "movie", title: "Sci-Fi Film Festival", date: "Sep 14, 2026", location: "IMAX Theater" },
  
  // Date (5)
  { id: 31, eventType: "date", title: "Rooftop Dinner for Two", date: "Feb 14, 2026", location: "Skyline Restaurant" },
  { id: 32, eventType: "date", title: "Sunset Picnic Date", date: "May 24, 2026", location: "Hilltop Gardens" },
  { id: 33, eventType: "date", title: "Wine Tasting Evening", date: "Apr 19, 2026", location: "Valley Vineyard" },
  { id: 34, eventType: "date", title: "Jazz Night Out", date: "Jun 7, 2026", location: "Blue Note Club" },
  { id: 35, eventType: "date", title: "Cooking Class Together", date: "Mar 29, 2026", location: "Culinary Studio" },
  
  // Concert (5)
  { id: 36, eventType: "concert", title: "Indie Rock Live Show", date: "Mar 1, 2026", location: "The Fillmore" },
  { id: 37, eventType: "concert", title: "Symphony Under the Stars", date: "Jun 15, 2026", location: "Amphitheater" },
  { id: 38, eventType: "concert", title: "Hip Hop Night Out", date: "Aug 22, 2026", location: "Stadium Arena" },
  { id: 39, eventType: "concert", title: "Acoustic Sessions Live", date: "Apr 11, 2026", location: "Intimate Venue" },
  { id: 40, eventType: "concert", title: "Electronic Music Showcase", date: "Nov 8, 2026", location: "Warehouse District" },
];

interface MasonryItem {
  id: number;
  background: string;
  textColor: string;
  isImage?: boolean;
  eventSeed?: EventSeed;
  fontId?: string;
}

interface PositionedItem extends MasonryItem {
  x: number;
  y: number;
  width: number;
  height: number;
  column: number;
}

const solidColors = Object.values(solidColorPresets);
const gradients = Object.values(gradientPresets);

// Helper to convert gradient preset to CSS background
function gradientToCSS(gradient: { direction: string; stops: string[] }): string {
  const directionMap: Record<string, string> = {
    north: 'to top',
    south: 'to bottom',
    east: 'to right',
    west: 'to left',
  };
  const cssDirection = directionMap[gradient.direction] || 'to bottom';
  return `linear-gradient(${cssDirection}, ${gradient.stops.join(', ')})`;
}

// Photographic images from occasion-images
const photoImages = Object.values(occasionImages).filter((v, i, arr) => arr.indexOf(v) === i); // unique only

// Combined styles: solid colors + gradients + photographic
const allStyles: { background: string; textColor: string; isImage?: boolean }[] = [
  ...solidColors,
  ...gradients.slice(0, 12).map(g => ({
    background: gradientToCSS(g),
    textColor: g.stops[0].startsWith('#F') || g.stops[0].startsWith('#D') || g.stops[0].startsWith('#E') ? '#1A1A1A' : '#FFFFFF',
  })),
  ...photoImages.map(url => ({
    background: url,
    textColor: '#FFFFFF',
    isImage: true,
  })),
];

// Seeded random for consistent layout
const seededRandom = (seed: number) => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

// Shuffle array using seeded random for consistency
function shuffleArray<T>(array: T[], seed: number): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(seededRandom(seed + i * 7) * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Generate masonry items with randomly shuffled styles (solid + gradient) per column
function generateMasonryItems(count: number, seed: number, eventSeeds: EventSeed[], columns: number, useMixedFonts: boolean = false): MasonryItem[] {
  const items: MasonryItem[] = [];
  const hasSeeds = eventSeeds.length > 0;
  
  // Create shuffled style palettes for each column (different seed per column)
  // Uses combined allStyles (solid colors + gradients)
  const shuffledStylesPerColumn = Array.from({ length: columns }, (_, colIndex) => 
    shuffleArray(allStyles, seed + colIndex * 100)
  );
  
  // Shuffle fonts if mixed fonts are enabled
  const shuffledFonts = useMixedFonts ? shuffleArray(fontCatalog, seed + 200) : [];
  
  // Track which item index we're at for each column
  const columnItemIndices = new Array(columns).fill(0);
  
  for (let i = 0; i < count; i++) {
    // Distribute items round-robin to estimate which column this item will be in
    const estimatedColumn = i % columns;
    const itemIndexInColumn = columnItemIndices[estimatedColumn];
    columnItemIndices[estimatedColumn]++;
    
    // Get style from this column's shuffled palette
    const styleIndex = itemIndexInColumn % shuffledStylesPerColumn[estimatedColumn].length;
    const style = shuffledStylesPerColumn[estimatedColumn][styleIndex];
    
    const seedIndex = hasSeeds 
      ? Math.floor(seededRandom(seed + i * 13) * eventSeeds.length)
      : 0;
    
    // Assign font if mixed fonts are enabled
    const fontId = useMixedFonts && shuffledFonts.length > 0
      ? shuffledFonts[Math.floor(seededRandom(seed + i * 17) * shuffledFonts.length)].id
      : undefined;
    
    items.push({
      id: i,
      background: style.background,
      textColor: style.textColor,
      isImage: (style as any).isImage || false,
      eventSeed: hasSeeds ? eventSeeds[seedIndex] : undefined,
      fontId,
    });
  }
  return items;
}

// Hook for responsive column count based on container width
function useColumns(containerWidth: number, isMobile: boolean) {
  const [columns, setColumns] = useState(3);
  
  useEffect(() => {
    // Mobile: single column for cleaner look
    if (isMobile) {
      setColumns(1);
      return;
    }
    // Desktop: max 3 columns with minimum 320px card width
    // Cap container at 1200px for grid calculation
    const effectiveWidth = Math.min(containerWidth, 1200);
    const gap = 48;
    const padding = 96;
    const available = effectiveWidth - padding;
    // Calculate max columns that fit with 320px minimum card width
    const maxCols = Math.floor((available + gap) / (320 + gap));
    const cols = Math.max(2, Math.min(3, maxCols));
    setColumns(cols);
  }, [containerWidth, isMobile]);
  
  return columns;
}

interface HeroLandingProps {
  onSaveClick: () => void;
  onShareClick: () => void;
  onScrolledPast: (isPast: boolean) => void;
  showActionButtons?: boolean;
  eventType?: string;
  showEventType?: boolean;
  onEventTypeClick?: () => void;
  theme?: "dark" | "light";
  coverInfoStyle?: "flip" | "page";
  onThemeChange?: (theme: "dark" | "light") => void;
  onCoverInfoStyleChange?: (style: "flip" | "page") => void;
  onMixedFontsChange?: (useMixedFonts: boolean) => void;
  hideHeroContent?: boolean;
  onLogoClick?: () => void;
  useMixedFonts?: boolean;
  aspectRatio?: '1:1' | '9:16';
  onAspectRatioChange?: (ratio: '1:1' | '9:16') => void;
}

export function HeroLanding({ onSaveClick, onShareClick, onScrolledPast, showActionButtons = false, eventType, showEventType = false, onEventTypeClick, theme = "dark", coverInfoStyle = "page", onThemeChange, onCoverInfoStyleChange, onMixedFontsChange, hideHeroContent = false, onLogoClick, useMixedFonts = true, aspectRatio = '1:1', onAspectRatioChange }: HeroLandingProps) {
  const isLight = theme === "light";
  const heroRef = useRef<HTMLDivElement>(null);
  const masonryContainerRef = useRef<HTMLDivElement>(null);
  const columnRefs = useRef<(HTMLDivElement | null)[]>([]);
  const animationsRef = useRef<gsap.core.Tween[]>([]);
  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const mobileAnimRef = useRef<gsap.core.Tween | null>(null);
  const mobileVelocityRef = useRef(0);
  const mobileDragStartRef = useRef({ x: 0, time: 0 });
  
  // Track container width for proper column/card sizing
  const [containerWidth, setContainerWidth] = useState(600);
  const isMobile = useIsMobile();
  const columns = useColumns(containerWidth, isMobile);
  
  // Use static event seeds - no API delay, immediate display
  const eventSeeds = STATIC_EVENT_SEEDS;
  
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [columnHeights, setColumnHeights] = useState<number[]>([]);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  
  // Measure container width with ResizeObserver
  useEffect(() => {
    const container = masonryContainerRef.current;
    if (!container) return;
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    
    observer.observe(container);
    // Initial measurement
    setContainerWidth(container.offsetWidth);
    
    return () => observer.disconnect();
  }, []);

  // Generate items with randomized colors per column - regenerate when columns or seeds change
  const items = useMemo(() => {
    return generateMasonryItems(30, 42, eventSeeds, columns, useMixedFonts);
  }, [eventSeeds, columns, useMixedFonts]);

  // Preload fonts when mixed fonts are enabled
  useEffect(() => {
    if (useMixedFonts) {
      const fontIds = fontCatalog.map(font => font.id);
      ensureFontsReady(fontIds).catch(err => {
        console.error('Failed to preload fonts:', err);
      });
    }
  }, [useMixedFonts]);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const headerOpacity = useTransform(scrollYProgress, [0, 0.3], [0, 1]);
  const heroContentOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.95]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    onScrolledPast(latest > 0.8);
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  // Organize items into columns with positions
  const columnData = useMemo(() => {
    const gap = 48;
    const padding = 96; // 48 left + 48 right
    // Cap grid at 1200px max width
    const effectiveContainer = Math.min(containerWidth, 1200);
    const availableWidth = effectiveContainer - padding;
    const columnWidth = (availableWidth - (columns - 1) * gap) / columns;
    // Cap card size at 360px max to prevent oversized cards
    const cardSize = Math.min(columnWidth, 360);
    const heightMultiplier = aspectRatio === '9:16' ? (16/9) : 1;
    const cardHeight = cardSize * heightMultiplier;
    
    // Distribute items across columns
    const columnItems: PositionedItem[][] = Array.from({ length: columns }, () => []);
    const colHeights = new Array(columns).fill(0);
    
    items.forEach((item, index) => {
      const shortestCol = colHeights.indexOf(Math.min(...colHeights));
      const y = colHeights[shortestCol];
      
      columnItems[shortestCol].push({
        ...item,
        x: 0,
        y,
        width: cardSize,
        height: cardHeight,
        column: shortestCol,
      });
      
      colHeights[shortestCol] += cardHeight + gap;
    });
    
    return {
      columnItems,
      colHeights,
      columnWidth,
      gap,
    };
  }, [items, columns, containerWidth, aspectRatio]);

  // Update column heights state for animation
  useLayoutEffect(() => {
    setColumnHeights(columnData.colHeights);
  }, [columnData.colHeights]);

  // Mobile horizontal items layout
  const mobileItems = useMemo(() => {
    if (!isMobile) return [];
    const cardSize = Math.min(300, containerWidth * (aspectRatio === '9:16' ? 0.6 : 0.75));
    const heightMultiplier = aspectRatio === '9:16' ? (16/9) : 1;
    const cardHeight = cardSize * heightMultiplier;
    const gap = 32;
    let xPos = 0;
    
    return items.map((item, index) => {
      const x = xPos;
      xPos += cardSize + gap;
      return {
        ...item,
        x,
        y: 0,
        width: cardSize,
        height: cardHeight,
        column: 0,
      };
    });
  }, [items, isMobile, containerWidth, aspectRatio]);

  const mobileTrackWidth = useMemo(() => {
    if (mobileItems.length === 0) return 0;
    const lastItem = mobileItems[mobileItems.length - 1];
    return lastItem.x + lastItem.width + 16;
  }, [mobileItems]);

  // GSAP animations - desktop: vertical columns, mobile: horizontal with swipe
  useEffect(() => {
    // Don't animate if content is hidden or motion is reduced
    if (hideHeroContent || prefersReducedMotion) {
      // Kill existing animations when hiding
      animationsRef.current.forEach(anim => anim.kill());
      animationsRef.current = [];
      if (mobileAnimRef.current) {
        mobileAnimRef.current.kill();
        mobileAnimRef.current = null;
      }
      return;
    }
    
    // Kill existing animations before restarting
    animationsRef.current.forEach(anim => anim.kill());
    animationsRef.current = [];
    if (mobileAnimRef.current) {
      mobileAnimRef.current.kill();
      mobileAnimRef.current = null;
    }
    
    // Small delay to ensure DOM is ready after content becomes visible
    const timeoutId = setTimeout(() => {
      if (isMobile) {
        // Mobile: horizontal animation with loop
        if (!mobileTrackRef.current || mobileTrackWidth === 0) return;
        
        const baseDuration = 160; // 75% slower than original (was 40, then 80)
        const anim = gsap.fromTo(
          mobileTrackRef.current,
          { x: 0 },
          {
            x: -mobileTrackWidth,
            duration: baseDuration,
            ease: "none",
            repeat: -1,
            modifiers: {
              x: gsap.utils.unitize(x => parseFloat(x) % mobileTrackWidth)
            }
          }
        );
        
        mobileAnimRef.current = anim;
      } else {
        // Desktop: vertical column animations
        if (columnHeights.length === 0 || !masonryContainerRef.current) return;
        
        const baseDuration = 78;
        const speedVariations = [0, 0.35, -0.25, 0.45, -0.35];
        
        columnRefs.current.forEach((ref, index) => {
          if (!ref || !columnHeights[index]) return;
          
          const variation = speedVariations[index % speedVariations.length];
          const duration = baseDuration * (1 + variation);
          const columnHeight = columnHeights[index];
          
          const anim = gsap.fromTo(
            ref,
            { y: 0 },
            {
              y: -columnHeight,
              duration,
              ease: "none",
              repeat: -1,
            }
          );
          
          animationsRef.current.push(anim);
        });
      }
    }, 50);
    
    return () => {
      clearTimeout(timeoutId);
      animationsRef.current.forEach(anim => anim.kill());
      animationsRef.current = [];
      if (mobileAnimRef.current) {
        mobileAnimRef.current.kill();
        mobileAnimRef.current = null;
      }
    };
  }, [columnHeights, prefersReducedMotion, isMobile, mobileTrackWidth, hideHeroContent]);

  // Mobile touch handlers for swipe with inertia
  const handleMobileTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isMobile || !mobileAnimRef.current) return;
    
    mobileDragStartRef.current = {
      x: e.touches[0].clientX,
      time: Date.now(),
    };
    mobileVelocityRef.current = 0;
    
    // Pause the auto animation while dragging
    mobileAnimRef.current.pause();
  }, [isMobile]);

  const handleMobileTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isMobile || !mobileTrackRef.current || !mobileAnimRef.current) return;
    
    const currentX = e.touches[0].clientX;
    const deltaX = currentX - mobileDragStartRef.current.x;
    const deltaTime = Date.now() - mobileDragStartRef.current.time;
    
    // Update velocity for inertia
    if (deltaTime > 0) {
      mobileVelocityRef.current = deltaX / deltaTime * 15; // Scale velocity
    }
    
    // Apply drag offset to current position
    const currentProgress = mobileAnimRef.current.progress();
    const currentOffset = currentProgress * mobileTrackWidth;
    const newOffset = currentOffset - deltaX;
    
    // Wrap around
    const wrappedOffset = ((newOffset % mobileTrackWidth) + mobileTrackWidth) % mobileTrackWidth;
    const newProgress = wrappedOffset / mobileTrackWidth;
    
    mobileAnimRef.current.progress(newProgress);
    
    mobileDragStartRef.current = {
      x: currentX,
      time: Date.now(),
    };
  }, [isMobile, mobileTrackWidth]);

  const handleMobileTouchEnd = useCallback(() => {
    if (!isMobile || !mobileAnimRef.current) return;
    
    const velocity = mobileVelocityRef.current;
    
    if (Math.abs(velocity) > 0.5) {
      // Apply inertial scrolling - speed up/slow down based on swipe direction
      const baseTimeScale = 1;
      const inertiaBoost = Math.min(Math.abs(velocity) * 0.3, 5);
      
      // Swipe left (negative velocity) = speed up (move faster in animation direction)
      // Swipe right (positive velocity) = reverse/slow down
      const newTimeScale = velocity < 0 
        ? baseTimeScale + inertiaBoost 
        : Math.max(-inertiaBoost, -3);
      
      mobileAnimRef.current.timeScale(newTimeScale);
      mobileAnimRef.current.play();
      
      // Gradually return to normal speed
      gsap.to(mobileAnimRef.current, {
        timeScale: 1,
        duration: 2,
        ease: "power2.out",
      });
    } else {
      // Resume normal animation
      mobileAnimRef.current.timeScale(1);
      mobileAnimRef.current.play();
    }
    
    mobileVelocityRef.current = 0;
  }, [isMobile]);

  // Scale on hover handlers
  const handleMouseEnter = (id: number) => {
    gsap.to(`[data-masonry-id="${id}"]`, {
      scale: 1.05,
      duration: 0.3,
      ease: "power2.out",
    });
  };

  const handleMouseLeave = (id: number) => {
    gsap.to(`[data-masonry-id="${id}"]`, {
      scale: 1,
      duration: 0.3,
      ease: "power2.out",
    });
  };

  const scrollToContent = () => {
    const element = document.getElementById("occasion-section");
    element?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {/* Sticky Header - full width floating rounded bar with blur */}
      <header className="fixed top-0 left-0 right-0 z-50 pt-3 md:pt-4">
        {/* Event Type Button - centered to full viewport, appears after occasion selection */}
        <AnimatePresence>
          {showEventType && eventType && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9, x: "-50%" }}
              animate={{ opacity: 1, scale: 1, x: "-50%" }}
              exit={{ opacity: 0, scale: 0.9, x: "-50%" }}
              transition={{ duration: 0.2 }}
              onClick={onEventTypeClick}
              style={{ 
                backgroundColor: isLight ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                left: '50%',
              }}
              className={`absolute top-3 md:top-4 rounded-full px-4 md:px-5 h-[44px] md:h-[48px] flex items-center gap-2 shadow-lg active:opacity-60 transition-colors ${isLight ? 'border border-black/10 shadow-black/5 hover:bg-black/5' : 'border border-white/10 shadow-black/20 hover:bg-white/10'}`}
              data-testid="button-event-type"
            >
              {(() => {
                const IconComponent = occasionIcons[eventType] || Pencil;
                return <IconComponent className={`w-[18px] h-[18px] md:w-[20px] md:h-[20px] ${isLight ? 'text-black' : 'text-white'}`} strokeWidth={1.5} />;
              })()}
              <span className={`text-[15px] md:text-[16px] font-medium founders-grotesk ${isLight ? 'text-black' : 'text-white'}`}>{eventType}</span>
            </motion.button>
          )}
        </AnimatePresence>
        
        <div className="max-w-7xl mx-auto px-3 md:px-4">
          <div className="flex justify-between items-center">
            <motion.button 
              onClick={onLogoClick}
              style={{ 
                opacity: headerOpacity,
                backgroundColor: isLight ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
              }}
              className={`rounded-full px-5 md:px-6 h-[44px] md:h-[48px] flex items-center shadow-lg active:opacity-60 transition-opacity ${isLight ? 'border border-black/10 shadow-black/5' : 'border border-white/10 shadow-black/20'}`}
              data-testid="button-logo-home"
            >
              <h1 className={`text-[17px] md:text-[18px] font-medium leading-tight tracking-tight ${isLight ? 'text-black' : 'text-white'}`} style={{ fontFamily: "'Anton', sans-serif" }}>BUZZ</h1>
            </motion.button>
            
            <motion.div 
              style={{ 
                opacity: headerOpacity,
                backgroundColor: isLight ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
              }}
              className={`rounded-full px-1.5 h-[44px] md:h-[48px] flex flex-row-reverse items-center gap-2 shadow-lg overflow-hidden ${isLight ? 'border border-black/10 shadow-black/5' : 'border border-white/10 shadow-black/20'}`}
            >
              {/* Mobile: More icon with bottom sheet */}
              <div className="md:hidden flex-shrink-0">
                <Drawer open={moreSheetOpen} onOpenChange={setMoreSheetOpen}>
                  <DrawerTrigger asChild>
                    <button
                      className={`w-[36px] h-[36px] rounded-full flex items-center justify-center active:opacity-60 transition-all ${isLight ? 'text-black hover:bg-black/10' : 'text-white hover:bg-white/10'}`}
                      data-testid="button-more-mobile"
                    >
                      <MoreHorizontal className="w-[20px] h-[20px]" strokeWidth={1.5} />
                    </button>
                  </DrawerTrigger>
                  <DrawerContent className={isLight ? "bg-white border-t border-black/10" : "bg-[#1a1a1a] border-t border-white/10"}>
                    <div className="p-4 pb-8 space-y-4">
                      {/* Theme Toggle */}
                      <div className="space-y-2">
                        <div className={`text-sm font-medium founders-grotesk ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>Appearance</div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => {
                              onThemeChange?.("light");
                            }}
                            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                              theme === "light" 
                                ? (isLight ? "bg-black text-white" : "bg-white text-black")
                                : (isLight ? "bg-[#f0f0f0] text-[#666]" : "bg-[#2a2a2a] text-[#888]")
                            }`}
                            data-testid="drawer-theme-light"
                          >
                            <Sun className="w-4 h-4" />
                            Light
                          </button>
                          <button
                            onClick={() => {
                              onThemeChange?.("dark");
                            }}
                            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                              theme === "dark" 
                                ? (isLight ? "bg-black text-white" : "bg-white text-black")
                                : (isLight ? "bg-[#f0f0f0] text-[#666]" : "bg-[#2a2a2a] text-[#888]")
                            }`}
                            data-testid="drawer-theme-dark"
                          >
                            <Moon className="w-4 h-4" />
                            Dark
                          </button>
                        </div>
                        {/* Mixed Fonts Toggle */}
                        <button
                          onClick={() => {
                            onMixedFontsChange?.(!useMixedFonts);
                          }}
                          className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                            useMixedFonts
                              ? (isLight ? "bg-black text-white" : "bg-white text-black")
                              : (isLight ? "bg-[#f0f0f0] text-[#666]" : "bg-[#2a2a2a] text-[#888]")
                          }`}
                          data-testid="drawer-mixed-fonts"
                        >
                          <span>Mixed Fonts</span>
                          <span className={`text-xs ${useMixedFonts ? (isLight ? "text-white/80" : "text-black/80") : (isLight ? "text-[#999]" : "text-[#666]")}`}>
                            {useMixedFonts ? "ON" : "OFF"}
                          </span>
                        </button>
                      </div>

                      {/* Dimensions Toggle */}
                      <div className={`space-y-2 pt-2 border-t ${isLight ? 'border-[#ddd]' : 'border-[#333]'}`}>
                        <div className={`text-sm font-medium founders-grotesk ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>Dimensions</div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => onAspectRatioChange?.("1:1")}
                            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                              aspectRatio === "1:1" 
                                ? (isLight ? "bg-black text-white" : "bg-white text-black")
                                : (isLight ? "bg-[#f0f0f0] text-[#666]" : "bg-[#2a2a2a] text-[#888]")
                            }`}
                          >
                            Square
                          </button>
                          <button
                            onClick={() => onAspectRatioChange?.("9:16")}
                            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                              aspectRatio === "9:16" 
                                ? (isLight ? "bg-black text-white" : "bg-white text-black")
                                : (isLight ? "bg-[#f0f0f0] text-[#666]" : "bg-[#2a2a2a] text-[#888]")
                            }`}
                          >
                            Portrait
                          </button>
                        </div>
                      </div>

                      {/* Info Style Toggle */}
                      <div className={`space-y-2 pt-2 border-t ${isLight ? 'border-[#ddd]' : 'border-[#333]'}`}>
                        <div className={`text-sm font-medium founders-grotesk ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>Info Layout</div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => {
                              onCoverInfoStyleChange?.("flip");
                            }}
                            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                              coverInfoStyle === "flip" 
                                ? (isLight ? "bg-black text-white" : "bg-white text-black")
                                : (isLight ? "bg-[#f0f0f0] text-[#666]" : "bg-[#2a2a2a] text-[#888]")
                            }`}
                            data-testid="drawer-info-style-flip"
                          >
                            <RotateCcw className="w-4 h-4" />
                            Flip
                          </button>
                          <button
                            onClick={() => {
                              onCoverInfoStyleChange?.("page");
                            }}
                            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                              coverInfoStyle === "page" 
                                ? (isLight ? "bg-black text-white" : "bg-white text-black")
                                : (isLight ? "bg-[#f0f0f0] text-[#666]" : "bg-[#2a2a2a] text-[#888]")
                            }`}
                            data-testid="drawer-info-style-page"
                          >
                            <FileText className="w-4 h-4" />
                            Page
                          </button>
                        </div>
                      </div>

                      {/* Share Action */}
                      <button
                        onClick={() => {
                          setMoreSheetOpen(false);
                          onShareClick();
                        }}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl transition-colors ${isLight ? 'hover:bg-black/5 active:bg-black/10' : 'hover:bg-white/5 active:bg-white/10'}`}
                        data-testid="drawer-share"
                      >
                        <ArrowUpFromLine className={`w-5 h-5 ${isLight ? 'text-black' : 'text-white'}`} strokeWidth={1.5} />
                        <span className={`text-[16px] founders-grotesk ${isLight ? 'text-black' : 'text-white'}`}>Share</span>
                      </button>

                      {/* Save Action */}
                      <button
                        onClick={() => {
                          setMoreSheetOpen(false);
                          onSaveClick();
                        }}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl transition-colors ${isLight ? 'hover:bg-black/5 active:bg-black/10' : 'hover:bg-white/5 active:bg-white/10'}`}
                        data-testid="drawer-save"
                      >
                        <ArrowDownToLine className={`w-5 h-5 ${isLight ? 'text-black' : 'text-white'}`} strokeWidth={1.5} />
                        <span className={`text-[16px] founders-grotesk ${isLight ? 'text-black' : 'text-white'}`}>Save</span>
                      </button>
                    </div>
                  </DrawerContent>
                </Drawer>
              </div>

              {/* Desktop: More menu with popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    className={`hidden md:flex w-[40px] h-[40px] rounded-full items-center justify-center active:opacity-60 transition-all flex-shrink-0 ${isLight ? 'text-black hover:bg-black/10' : 'text-white hover:bg-white/10'}`}
                    data-testid="button-more"
                  >
                    <MoreHorizontal className="w-[22px] h-[22px]" strokeWidth={1.5} />
                  </button>
                </PopoverTrigger>
                <PopoverContent 
                  align="end" 
                  sideOffset={8}
                  className={`w-64 p-2 ${isLight ? 'bg-white border-[#ddd]' : 'bg-[#1a1a1a] border-[#333]'}`}
                >
                  <div className="space-y-2">
                    {/* Theme Toggle */}
                    <div className="space-y-2 px-2">
                      <div className={`text-xs font-medium founders-grotesk ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>Appearance</div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => onThemeChange?.("light")}
                          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                            theme === "light" 
                              ? (isLight ? "bg-black text-white" : "bg-white text-black")
                              : (isLight ? "bg-[#f0f0f0] text-[#666] hover:bg-[#e0e0e0]" : "bg-[#2a2a2a] text-[#888] hover:bg-[#333]")
                          }`}
                          data-testid="popover-theme-light"
                        >
                          <Sun className="w-4 h-4" />
                          Light
                        </button>
                        <button
                          onClick={() => onThemeChange?.("dark")}
                          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                            theme === "dark" 
                              ? (isLight ? "bg-black text-white" : "bg-white text-black")
                              : (isLight ? "bg-[#f0f0f0] text-[#666] hover:bg-[#e0e0e0]" : "bg-[#2a2a2a] text-[#888] hover:bg-[#333]")
                          }`}
                          data-testid="popover-theme-dark"
                        >
                          <Moon className="w-4 h-4" />
                          Dark
                        </button>
                      </div>
                      {/* Mixed Fonts Toggle */}
                      <button
                        onClick={() => onMixedFontsChange?.(!useMixedFonts)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                          useMixedFonts
                            ? (isLight ? "bg-black text-white" : "bg-white text-black")
                            : (isLight ? "bg-[#f0f0f0] text-[#666] hover:bg-[#e0e0e0]" : "bg-[#2a2a2a] text-[#888] hover:bg-[#333]")
                        }`}
                        data-testid="popover-mixed-fonts"
                      >
                        <span>Mixed Fonts</span>
                        <span className={`text-xs ${useMixedFonts ? (isLight ? "text-white/80" : "text-black/80") : (isLight ? "text-[#999]" : "text-[#666]")}`}>
                          {useMixedFonts ? "ON" : "OFF"}
                        </span>
                      </button>
                    </div>

                    {/* Dimensions Toggle */}
                    <div className={`space-y-2 px-2 pt-2 border-t ${isLight ? 'border-[#ddd]' : 'border-[#333]'}`}>
                      <div className={`text-xs font-medium founders-grotesk ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>Dimensions</div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => onAspectRatioChange?.("1:1")}
                          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                            aspectRatio === "1:1" 
                              ? (isLight ? "bg-black text-white" : "bg-white text-black")
                              : (isLight ? "bg-[#f0f0f0] text-[#666] hover:bg-[#e0e0e0]" : "bg-[#2a2a2a] text-[#888] hover:bg-[#333]")
                          }`}
                        >
                          Square
                        </button>
                        <button
                          onClick={() => onAspectRatioChange?.("9:16")}
                          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                            aspectRatio === "9:16" 
                              ? (isLight ? "bg-black text-white" : "bg-white text-black")
                              : (isLight ? "bg-[#f0f0f0] text-[#666] hover:bg-[#e0e0e0]" : "bg-[#2a2a2a] text-[#888] hover:bg-[#333]")
                          }`}
                        >
                          Portrait
                        </button>
                      </div>
                    </div>

                    {/* Info Style Toggle */}
                    <div className={`space-y-2 px-2 pt-2 border-t ${isLight ? 'border-[#ddd]' : 'border-[#333]'}`}>
                      <div className={`text-xs font-medium founders-grotesk ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>Info Layout</div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => onCoverInfoStyleChange?.("flip")}
                          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                            coverInfoStyle === "flip" 
                              ? (isLight ? "bg-black text-white" : "bg-white text-black")
                              : (isLight ? "bg-[#f0f0f0] text-[#666] hover:bg-[#e0e0e0]" : "bg-[#2a2a2a] text-[#888] hover:bg-[#333]")
                          }`}
                          data-testid="popover-info-style-flip"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Flip
                        </button>
                        <button
                          onClick={() => onCoverInfoStyleChange?.("page")}
                          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                            coverInfoStyle === "page" 
                              ? (isLight ? "bg-black text-white" : "bg-white text-black")
                              : (isLight ? "bg-[#f0f0f0] text-[#666] hover:bg-[#e0e0e0]" : "bg-[#2a2a2a] text-[#888] hover:bg-[#333]")
                          }`}
                          data-testid="popover-info-style-page"
                        >
                          <FileText className="w-4 h-4" />
                          Page
                        </button>
                      </div>
                    </div>

                    {/* Share Action */}
                    <button
                      onClick={onShareClick}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-colors ${
                        isLight ? 'hover:bg-black/5 active:bg-black/10 text-black' : 'hover:bg-white/5 active:bg-white/10 text-white'
                      }`}
                      data-testid="popover-share"
                    >
                      <ArrowUpFromLine className="w-4 h-4" strokeWidth={1.5} />
                      Share
                    </button>

                    {/* Save Action */}
                    <button
                      onClick={onSaveClick}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium founders-grotesk transition-colors ${
                        isLight ? 'hover:bg-black/5 active:bg-black/10 text-black' : 'hover:bg-white/5 active:bg-white/10 text-white'
                      }`}
                      data-testid="popover-save"
                    >
                      <ArrowDownToLine className="w-4 h-4" strokeWidth={1.5} />
                      Save
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
            </motion.div>
          </div>
        </div>
      </header>
      {/* Hero Section - 2 Column Layout (stacks on mobile) - Hidden in customize mode */}
      {!hideHeroContent && (
      <section
        id="hero-section"
        ref={heroRef}
        className={`snap-start relative min-h-screen overflow-hidden transition-colors duration-300 ${isLight ? 'bg-[#f5f5f5]' : 'bg-[#0a0a0a]'}`}
        style={{ position: "relative", paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="h-screen flex flex-col md:flex-row justify-between md:justify-start md:gap-16">
          {/* Left Column - Hero Content (top on mobile) */}
          <motion.div
            style={{ opacity: heroContentOpacity, scale: heroScale }}
            className="w-full md:w-1/4 h-auto md:h-full flex flex-col items-center md:items-start justify-center px-8 md:px-12 lg:px-16 z-20 pt-[calc(env(safe-area-inset-top)+4vh)] pb-4 md:py-0"
          >
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className={`text-[83px] md:text-[64px] lg:text-[96px] font-medium leading-none tracking-tight mb-4 md:mb-6 italic text-center md:text-left ${isLight ? 'text-black' : 'text-white'}`}
              style={{ fontFamily: "'Anton', sans-serif", paddingRight: '0.15em' }}
            >BUZZ</motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className={`text-[24px] md:text-[22px] max-w-md mb-0 md:mb-10 founders-grotesk text-center md:text-left leading-tight ${isLight ? 'text-black/80' : 'text-white'}`}
            >Create stunning invites for group activities</motion.p>

            {/* Desktop only: Get Started button in left column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="hidden md:block"
            >
              <Button
                onClick={scrollToContent}
                className={`px-8 py-6 rounded-full font-medium text-[16px] h-auto founders-grotesk pt-[16px] pb-[16px] ${isLight ? 'bg-black hover:bg-black/90 text-white' : 'bg-white hover:bg-white/90 text-black'}`}
                data-testid="button-get-started"
              >
                Get Started
              </Button>
            </motion.div>
          </motion.div>

          {/* Right Column - Floating Masonry Covers (below on mobile) */}
          <div 
            ref={masonryContainerRef}
            className="w-full md:w-3/4 md:h-full relative overflow-hidden z-10"
            style={{ 
              perspective: '1200px',
              height: isMobile ? 'auto' : undefined,
              flex: isMobile ? '1 1 auto' : undefined,
              minHeight: isMobile ? '180px' : undefined,
            }}
          >
            {/* Mobile: Horizontal floating track with swipe */}
            {isMobile ? (
              <div 
                className="h-full flex items-start overflow-hidden touch-pan-x"
                style={{ paddingLeft: 16, paddingRight: 16, paddingTop: '2%' }}
                onTouchStart={handleMobileTouchStart}
                onTouchMove={handleMobileTouchMove}
                onTouchEnd={handleMobileTouchEnd}
              >
                <div 
                  ref={mobileTrackRef}
                  className="flex items-center h-full"
                  style={{ 
                    gap: 32,
                    willChange: "transform",
                  }}
                >
                  {/* Original items + duplicated for seamless loop */}
                  {[...mobileItems, ...mobileItems.map(item => ({ ...item, id: item.id + 1000 }))].map((item) => (
                    <div
                      key={item.id}
                      data-masonry-id={item.id}
                      className="flex-shrink-0 rounded-lg cursor-pointer overflow-hidden relative"
                      style={{
                        width: item.width,
                        height: item.height,
                        background: item.isImage ? undefined : item.background,
                        backgroundImage: item.isImage ? `url('${item.background}')` : undefined,
                        backgroundSize: item.isImage ? 'cover' : undefined,
                        backgroundPosition: item.isImage ? 'center' : undefined,
                        boxShadow: '6px 10px 24px -4px rgba(0,0,0,0.18), 3px 6px 12px -2px rgba(0,0,0,0.12)',
                      }}
                    >
                      {/* Dark overlay for photo cards */}
                      {item.isImage && <div className="absolute inset-0 bg-black/30" />}
                      {/* Event info overlay */}
                      {item.eventSeed && (() => {
                        const isPortrait = aspectRatio === '9:16';
                        const titleMultiplier = isPortrait ? 0.15 : 0.118;
                        const secondaryMultiplier = isPortrait ? 0.075 : 0.059;
                        const minTitle = isPortrait ? 16 : 14;
                        const minSecondary = isPortrait ? 11 : 9;
                        
                        const titleSize = Math.min(Math.max(item.width * titleMultiplier, minTitle), 40);
                        const secondarySize = Math.min(Math.max(item.width * secondaryMultiplier, minSecondary), 20);
                        return (
                        <div 
                          className="absolute inset-0 flex flex-col justify-between"
                          style={{ 
                            color: item.textColor,
                            padding: '7%',
                          }}
                        >
                          <div>
                            <div 
                              className={item.fontId ? "" : "founders-grotesk line-clamp-3"}
                              style={{
                                fontFamily: item.fontId ? getFontFamily(item.fontId) : undefined,
                                fontSize: `${titleSize}px`,
                                fontWeight: 700,
                                lineHeight: 0.9,
                                letterSpacing: '-0.02em',
                                wordBreak: 'break-word',
                                textTransform: 'uppercase',
                              }}
                            >
                              {item.eventSeed.title}
                            </div>
                            <div 
                              className={item.fontId ? "mt-[2%]" : "mt-[2%] founders-grotesk"}
                              style={{
                                fontFamily: item.fontId ? getFontFamily(item.fontId) : undefined,
                                fontSize: `${secondarySize}px`,
                                fontWeight: 500,
                                lineHeight: 1.2,
                                letterSpacing: '-0.01em',
                              }}
                            >
                              {item.eventSeed.date}
                            </div>
                          </div>
                          <div 
                            className={item.fontId ? "truncate" : "founders-grotesk truncate"}
                            style={{
                              fontFamily: item.fontId ? getFontFamily(item.fontId) : undefined,
                              fontSize: `${secondarySize}px`,
                              fontWeight: 500,
                              lineHeight: 1.2,
                              letterSpacing: '-0.01em',
                            }}
                          >
                            {item.eventSeed.location}
                          </div>
                        </div>
                      );})()}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Desktop: Vertical masonry columns - max 3 columns, right-aligned */
              (<div 
                className="flex h-full ml-auto"
                style={{ 
                  gap: columnData.gap, 
                  paddingLeft: 48, 
                  paddingRight: 48,
                  maxWidth: 1200,
                  transformStyle: 'preserve-3d',
                }}
              >
                {columnData.columnItems.map((columnItems, colIndex) => {
                  const columnHeight = columnHeights[colIndex] || 0;
                  // Duplicate items for seamless loop
                  const duplicatedItems = [
                    ...columnItems,
                    ...columnItems.map(item => ({
                      ...item,
                      id: item.id + 1000,
                      y: item.y + columnHeight,
                    })),
                  ];
                  
                  return (
                    <div
                      key={colIndex}
                      ref={el => columnRefs.current[colIndex] = el}
                      className="relative"
                      style={{
                        width: columnData.columnWidth,
                        height: columnHeight * 2,
                        willChange: "transform",
                      }}
                    >
                      {duplicatedItems.map((item) => (
                        <div
                          key={item.id}
                          data-masonry-id={item.id}
                          className="absolute rounded-lg cursor-pointer overflow-hidden"
                          style={{
                            left: 0,
                            top: item.y,
                            width: item.width,
                            height: item.height,
                            background: item.isImage ? undefined : item.background,
                            backgroundImage: item.isImage ? `url('${item.background}')` : undefined,
                            backgroundSize: item.isImage ? 'cover' : undefined,
                            backgroundPosition: item.isImage ? 'center' : undefined,
                            willChange: "transform",
                            boxShadow: '6px 10px 24px -4px rgba(0,0,0,0.18), 3px 6px 12px -2px rgba(0,0,0,0.12)',
                            transform: 'translateZ(40px)',
                            transformStyle: 'preserve-3d',
                          }}
                          onMouseEnter={() => handleMouseEnter(item.id)}
                          onMouseLeave={() => handleMouseLeave(item.id)}
                        >
                          {/* Dark overlay for photo cards to improve text readability */}
                          {item.isImage && <div className="absolute inset-0 bg-black/30" />}
                          {/* Event info overlay - matches canvas preview layout exactly */}
                          {item.eventSeed && (() => {
                            const isPortrait = aspectRatio === '9:16';
                            const titleMultiplier = isPortrait ? 0.15 : 0.118;
                            const secondaryMultiplier = isPortrait ? 0.075 : 0.059;
                            const minTitle = isPortrait ? 16 : 14;
                            const minSecondary = isPortrait ? 11 : 9;
                            
                            const titleSize = Math.min(Math.max(item.width * titleMultiplier, minTitle), 40);
                            const secondarySize = Math.min(Math.max(item.width * secondaryMultiplier, minSecondary), 20);
                            return (
                            <div 
                              className="absolute inset-0 flex flex-col justify-between"
                              style={{ 
                                color: item.textColor,
                                padding: '7%',
                              }}
                            >
                              {/* Top section: Title + Date */}
                              <div>
                                {/* Title - UPPERCASE, bold, line-height 0.9 */}
                                <div 
                                  className={item.fontId ? "line-clamp-3" : "founders-grotesk line-clamp-3"}
                                  style={{
                                    ...(item.fontId ? { fontFamily: getFontFamily(item.fontId) } : {}),
                                    fontSize: `${titleSize}px`,
                                    fontWeight: 700,
                                    lineHeight: 0.9,
                                    letterSpacing: '-0.02em',
                                    wordBreak: 'break-word',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {item.eventSeed.title}
                                </div>
                                {/* Date below title - 50% font size, font-weight 500 */}
                                <div 
                                  className={item.fontId ? "mt-[2%]" : "mt-[2%] founders-grotesk"}
                                  style={{
                                    ...(item.fontId ? { fontFamily: getFontFamily(item.fontId) } : {}),
                                    fontSize: `${secondarySize}px`,
                                    fontWeight: 500,
                                    lineHeight: 1.2,
                                    letterSpacing: '-0.01em',
                                  }}
                                >
                                  {item.eventSeed.date}
                                </div>
                              </div>
                              {/* Bottom section: Venue/Location */}
                              <div 
                                className={item.fontId ? "truncate" : "founders-grotesk truncate"}
                                style={{
                                  ...(item.fontId ? { fontFamily: getFontFamily(item.fontId) } : {}),
                                  fontSize: `${secondarySize}px`,
                                  fontWeight: 500,
                                  lineHeight: 1.2,
                                  letterSpacing: '-0.01em',
                                }}
                              >
                                {item.eventSeed.location}
                              </div>
                            </div>
                          );})()}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>)
            )}
          </div>

          {/* Mobile only: Get Started button below covers */}
          {isMobile && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="flex justify-center pt-[4vh] pb-[6vh] z-40 relative"
            >
              <Button
                onClick={scrollToContent}
                className={`px-8 py-6 rounded-full font-medium text-[16px] h-auto founders-grotesk pt-[16px] pb-[16px] ${isLight ? 'bg-black hover:bg-black/90 text-white' : 'bg-white hover:bg-white/90 text-black'}`}
                data-testid="button-get-started-mobile"
              >
                Get Started
              </Button>
            </motion.div>
          )}
        </div>

        {/* Gradient Overlays - bottom-contained for readability without washing out cards */}
        <div 
          className="absolute inset-0 pointer-events-none z-5"
          style={{
            background: isLight 
              ? 'linear-gradient(to bottom, transparent 0%, transparent 65%, rgba(255,255,255,0.5) 80%, rgba(255,255,255,0.9) 95%, rgba(255,255,255,1) 100%)'
              : 'linear-gradient(to bottom, transparent 0%, transparent 50%, rgba(0,0,0,0.4) 70%, rgba(0,0,0,0.8) 90%, rgba(0,0,0,0.95) 100%)'
          }}
        />
        <div className={`absolute inset-0 pointer-events-none z-5 ${isLight ? 'bg-gradient-to-r from-white/20 via-transparent to-white/20' : 'bg-gradient-to-r from-black/30 via-transparent to-black/30'}`} />

      </section>
      )}
      {/* Gradient fade + progressive blur at bottom of hero */}
      {!hideHeroContent && (
      <div className="relative h-[40vh] -mt-[40vh] pointer-events-none z-5">
        {/* Base gradient layer */}
        <div 
          className="absolute inset-0"
          style={{
            background: isLight 
              ? 'linear-gradient(to bottom, transparent 0%, rgba(245,245,245,0.4) 40%, rgba(245,245,245,0.8) 70%, rgba(245,245,245,1) 100%)'
              : 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.4) 40%, rgba(0,0,0,0.8) 70%, rgba(0,0,0,1) 100%)',
          }}
        />
        {/* Blur layer on top */}
        <div 
          className="absolute inset-0"
          style={{
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 100%)',
          }}
        />
      </div>
      )}
    </>
  );
}
