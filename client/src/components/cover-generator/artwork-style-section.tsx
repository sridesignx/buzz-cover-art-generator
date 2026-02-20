import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { getOccasionImage } from "@/lib/occasion-images";

interface ArtworkStyleSectionProps {
  selectedStyle: "photographic" | "gradient" | "solid" | "animated" | null;
  onStyleSelect: (style: "photographic" | "gradient" | "solid" | "animated") => void;
  isTransitioning: boolean;
  onTransitionComplete: () => void;
  eventTitle?: string;
  eventType?: string;
  theme?: "dark" | "light";
  aspectRatio?: '1:1' | '9:16';
  onAspectRatioChange?: (ratio: '1:1' | '9:16') => void;
}

const styles = [
  { 
    id: "solid" as const, 
    label: "Solid",
    bgColor: "#D4E4C4",
    textColor: "#E85D3B",
  },
  { 
    id: "photographic" as const, 
    label: "Photo",
    bgColor: "#1a1a1a",
    textColor: "#ffffff",
    hasPhoto: true,
  },
  { 
    id: "gradient" as const, 
    label: "Gradient",
    gradient: "linear-gradient(135deg, #EF7A6C, #FFCE6F)",
    textColor: "#4A2A2A",
  },
  { 
    id: "animated" as const, 
    label: "Animated",
    bgColor: "#000000",
    textColor: "#CCFF00",
    hasAnimation: true,
  },
];

const DEFAULT_SAMPLE_EVENT = {
  title: "Summer Nights",
  date: "Dec 15",
  venue: "Fort Mason"
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { 
    opacity: 0, 
    y: 60,
    scale: 0.9,
  },
  visible: { 
    opacity: 1, 
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 100,
      damping: 15,
      mass: 1,
    },
  },
};

export function ArtworkStyleSection({ 
  selectedStyle, 
  onStyleSelect, 
  isTransitioning,
  onTransitionComplete,
  eventTitle,
  eventType,
  theme = "dark",
  aspectRatio = '1:1',
  onAspectRatioChange
}: ArtworkStyleSectionProps) {
  const isLight = theme === "light";
  const [hasAnimationStarted, setHasAnimationStarted] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [tiltAngles, setTiltAngles] = useState<{ [key: number]: { x: number; y: number } }>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Track scroll position to update active dot
  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    
    const scrollLeft = container.scrollLeft;
    const cardWidth = 300 + 24; // card width + gap
    const index = Math.round(scrollLeft / cardWidth);
    setActiveIndex(Math.min(Math.max(index, 0), styles.length - 1));
  };
  
  const sampleEvent = {
    title: eventTitle || DEFAULT_SAMPLE_EVENT.title,
    date: DEFAULT_SAMPLE_EVENT.date,
    venue: DEFAULT_SAMPLE_EVENT.venue
  };

  // Reset animation state when transitioning starts fresh
  useEffect(() => {
    if (isTransitioning) {
      setHasAnimationStarted(false);
    }
  }, [isTransitioning]);

  const handleStyleClick = (styleId: "photographic" | "gradient" | "solid") => {
    onStyleSelect(styleId);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>, index: number) => {
    const card = cardRefs.current[index];
    if (!card) return;
    
    const rect = card.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const mouseX = e.clientX - centerX;
    const mouseY = e.clientY - centerY;
    
    const maxTilt = 15;
    const tiltX = (mouseY / (rect.height / 2)) * -maxTilt;
    const tiltY = (mouseX / (rect.width / 2)) * maxTilt;
    
    setTiltAngles(prev => ({
      ...prev,
      [index]: { x: tiltX, y: tiltY }
    }));
  };

  const handleMouseEnter = (index: number) => {
    setHoveredCard(index);
  };

  const handleMouseLeave = (index: number) => {
    setHoveredCard(null);
    setTiltAngles(prev => ({
      ...prev,
      [index]: { x: 0, y: 0 }
    }));
  };

  return (
    <section 
      id="style-section" 
      className={`snap-start scroll-mt-16 relative min-h-screen overflow-hidden flex flex-col items-center justify-start px-0 md:px-6 pt-32 pb-20 transition-colors duration-300 ${isLight ? 'bg-[#f5f5f5]' : 'bg-black'}`}
    >
      <AnimatePresence>
        {!selectedStyle && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.4 }}
            className="text-center mb-24"
          >
            <h2 className={`text-[32px] md:text-[48px] font-medium leading-tight tracking-tight founders-grotesk mb-4 ${isLight ? 'text-black' : 'text-white'}`}>
              Choose your style
            </h2>
            <p className={`text-[16px] md:text-[18px] founders-grotesk max-w-md mx-auto ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>
              Pick a visual style for your cover art
            </p>
            
            <div className="flex items-center justify-center gap-3 mt-8">
              <button
                onClick={() => onAspectRatioChange?.('1:1')}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all border ${
                  aspectRatio === '1:1'
                    ? (isLight ? "bg-black text-white border-black" : "bg-white text-black border-white")
                    : (isLight ? "bg-white text-black border-gray-200 hover:border-gray-400" : "bg-[#222] text-white border-gray-800 hover:border-gray-600")
                }`}
              >
                Square
              </button>
              <button
                onClick={() => onAspectRatioChange?.('9:16')}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all border ${
                  aspectRatio === '9:16'
                    ? (isLight ? "bg-black text-white border-black" : "bg-white text-black border-white")
                    : (isLight ? "bg-white text-black border-gray-200 hover:border-gray-400" : "bg-[#222] text-white border-gray-800 hover:border-gray-600")
                }`}
              >
                Portrait
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        className={`flex overflow-x-auto snap-x snap-mandatory md:overflow-visible md:justify-center items-center gap-6 md:gap-16 w-full md:max-w-[1100px] px-8 md:px-0 py-16 md:py-0 scrollbar-hide ${
          selectedStyle && isTransitioning ? "pointer-events-none" : ""
        }`}
        style={{ perspective: "1200px", scrollPaddingLeft: '32px', scrollPaddingRight: '32px', marginTop: '-64px', marginBottom: '-64px' }}
      >
        {styles.map((style, index) => {
          const isSelected = selectedStyle === style.id;
          const isOther = selectedStyle && !isSelected;
          const isHovered = hoveredCard === index;
          const tilt = tiltAngles[index] || { x: 0, y: 0 };
          
          const baseShadow = "0 15px 35px -10px rgba(0,0,0,0.35)";
          const hoverShadow = "0 25px 50px -12px rgba(0,0,0,0.5)";
          
          return (
            <motion.div
              key={style.id}
              layoutId={isSelected ? "cover-preview" : undefined}
              variants={itemVariants}
              layout={isSelected}
              transition={isSelected ? { duration: 1.24, ease: [0.32, 0.72, 0, 1] } : undefined}
              animate={isOther ? {
                opacity: 0,
                y: -80,
                scale: 0.8,
                transition: { duration: 0.6, ease: "easeInOut" }
              } : isSelected ? {
                zIndex: 50,
                scale: 1,
                rotateX: 0,
                rotateY: 0,
                y: 0,
              } : undefined}
              onAnimationComplete={() => {
                if (isSelected && isTransitioning && !hasAnimationStarted) {
                  setHasAnimationStarted(true);
                  setTimeout(() => {
                    onTransitionComplete();
                  }, 100);
                }
              }}
              className="flex flex-col items-center flex-shrink-0 snap-center"
              style={{ 
                transformStyle: "preserve-3d",
              }}
            >
              <motion.button
                ref={el => cardRefs.current[index] = el}
                animate={!selectedStyle ? {
                  rotateX: tilt.x,
                  rotateY: tilt.y,
                  scale: isHovered ? 1.05 : 1,
                  y: isHovered ? -8 : 0,
                  z: isHovered ? 30 : 0,
                } : undefined}
                transition={{ 
                  type: "spring", 
                  stiffness: 300, 
                  damping: 20,
                  mass: 0.8
                }}
                whileTap={!selectedStyle ? { scale: 0.98 } : undefined}
                onClick={() => !isTransitioning && handleStyleClick(style.id)}
                onMouseMove={(e) => !selectedStyle && handleMouseMove(e, index)}
                onMouseEnter={() => !selectedStyle && handleMouseEnter(index)}
                onMouseLeave={() => !selectedStyle && handleMouseLeave(index)}
                className={`relative ${aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'} rounded-2xl overflow-hidden ${
                  isSelected 
                    ? "ring-0" 
                    : selectedStyle 
                      ? "ring-0"
                      : "ring-1 ring-white/20"
                }`}
                style={{ 
                  width: isSelected ? "100%" : "300px",
                  maxWidth: isSelected ? "none" : "300px",
                  boxShadow: isSelected ? "none" : (isHovered ? hoverShadow : baseShadow),
                  transformStyle: "preserve-3d",
                  transition: "box-shadow 0.3s ease",
                }}
                data-testid={`style-option-${style.id}`}
              >
                <div 
                  className="absolute inset-0"
                  style={{ 
                    background: style.gradient || style.bgColor,
                  }}
                />
                {style.hasPhoto && (
                  <div 
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                      backgroundImage: `url('${getOccasionImage(eventType)}')`,
                    }}
                  />
                )}
                {/* Text overlay with proportional sizing matching hero cards and cover preview */}
                {(() => {
                  const cardWidth = 300;
                  const titleSize = cardWidth * 0.118;
                  const secondarySize = cardWidth * 0.059;
                  const textColor = style.hasPhoto ? "#fff" : style.textColor;
                  return (
                    <div 
                      className="absolute inset-0 flex flex-col justify-between text-left"
                      style={{ padding: '7%' }}
                    >
                      {style.hasPhoto && (
                        <div className="absolute inset-0 bg-black/30" />
                      )}
                      <div className="relative z-10">
                        <div 
                          className="founders-grotesk line-clamp-3"
                          style={{
                            fontSize: `${titleSize}px`,
                            fontWeight: 700,
                            lineHeight: 0.9,
                            letterSpacing: '-0.02em',
                            wordBreak: 'break-word',
                            textTransform: 'uppercase',
                            color: textColor,
                          }}
                        >
                          {sampleEvent.title}
                        </div>
                        <div 
                          className="mt-[2%] founders-grotesk"
                          style={{
                            fontSize: `${secondarySize}px`,
                            fontWeight: 500,
                            lineHeight: 1.2,
                            letterSpacing: '-0.01em',
                            color: textColor,
                          }}
                        >
                          {sampleEvent.date}
                        </div>
                      </div>
                      <div 
                        className="founders-grotesk truncate relative z-10"
                        style={{
                          fontSize: `${secondarySize}px`,
                          fontWeight: 500,
                          lineHeight: 1.2,
                          letterSpacing: '-0.01em',
                          color: textColor,
                        }}
                      >
                        {sampleEvent.venue}
                      </div>
                    </div>
                  );
                })()}
              </motion.button>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Paging dots - mobile only */}
      <AnimatePresence>
        {!selectedStyle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="flex md:hidden gap-2 mt-6"
          >
            {styles.map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  const container = scrollContainerRef.current;
                  if (container) {
                    const cardWidth = 300 + 24;
                    container.scrollTo({ left: index * cardWidth, behavior: 'smooth' });
                  }
                }}
                className={`w-2 h-2 rounded-full transition-colors ${
                  activeIndex === index 
                    ? (isLight ? 'bg-black' : 'bg-white') 
                    : (isLight ? 'bg-black/20' : 'bg-white/20')
                }`}
                data-testid={`paging-dot-${index}`}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export { styles, DEFAULT_SAMPLE_EVENT };
