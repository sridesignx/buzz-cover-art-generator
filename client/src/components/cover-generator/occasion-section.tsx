import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { PartyPopper, Cake, Music, Users, Mountain, Film, Heart, Mic2, Pencil, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface OccasionSectionProps {
  selectedOccasion: string | null;
  onOccasionSelect: (occasion: string, customTitle?: string) => void;
  theme?: "dark" | "light";
}

const occasions = [
  { id: "party", label: "Party", icon: PartyPopper },
  { id: "birthday", label: "Birthday", icon: Cake },
  { id: "festival", label: "Festival", icon: Music },
  { id: "playdate", label: "Playdate", icon: Users },
  { id: "hike", label: "Hike", icon: Mountain },
  { id: "movie", label: "Movie", icon: Film },
  { id: "date", label: "Date", icon: Heart },
  { id: "concert", label: "Concert", icon: Mic2 },
  { id: "custom", label: "Something Else", icon: Pencil },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { 
    opacity: 0, 
    y: 40,
    scale: 0.95,
  },
  visible: { 
    opacity: 1, 
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 120,
      damping: 14,
    },
  },
};

export function OccasionSection({ 
  selectedOccasion, 
  onOccasionSelect,
  theme = "dark",
}: OccasionSectionProps) {
  const isLight = theme === "light";
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customEventType, setCustomEventType] = useState("");
  const [customTitle, setCustomTitle] = useState("");

  const handleOccasionClick = (label: string) => {
    if (label === "Something Else") {
      setShowCustomInput(true);
    } else {
      onOccasionSelect(label);
    }
  };

  const handleCustomSubmit = () => {
    if (customEventType.trim()) {
      onOccasionSelect(customEventType.trim(), customTitle.trim() || undefined);
    }
  };

  return (
    <section 
      id="occasion-section" 
      className={`snap-start relative min-h-screen overflow-hidden flex flex-col items-center justify-start px-6 pt-32 pb-20 transition-colors duration-300 ${isLight ? 'bg-[#f5f5f5]' : 'bg-black'}`}
    >
      <AnimatePresence mode="wait">
        {!selectedOccasion && !showCustomInput && (
          <motion.div
            key="header"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.4 }}
            className="text-center mb-12"
          >
            <h2 className={`text-[32px] md:text-[48px] font-medium leading-tight tracking-tight founders-grotesk mb-4 ${isLight ? 'text-black' : 'text-white'}`}>
              What's the occasion?
            </h2>
            <p className={`text-[16px] md:text-[18px] founders-grotesk max-w-md mx-auto ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>
              Pick the type of event you're creating a cover for
            </p>
          </motion.div>
        )}

        {showCustomInput && !selectedOccasion && (
          <motion.div
            key="custom-header"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.4 }}
            className="text-center mb-12"
          >
            <h2 className={`text-[32px] md:text-[48px] font-medium leading-tight tracking-tight founders-grotesk mb-4 ${isLight ? 'text-black' : 'text-white'}`}>
              Tell us more
            </h2>
            <p className={`text-[16px] md:text-[18px] founders-grotesk max-w-md mx-auto ${isLight ? 'text-[#666]' : 'text-[#888]'}`}>
              What kind of event is it?
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {!showCustomInput ? (
          <motion.div 
            key="grid"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            exit={{ opacity: 0, y: -40 }}
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-3 gap-3 md:gap-4 max-w-md w-full"
          >
            {occasions.map((occasion) => {
              const isSelected = selectedOccasion === occasion.label;
              const isOther = selectedOccasion && !isSelected;
              const IconComponent = occasion.icon;
              
              return (
                <motion.div
                  key={occasion.id}
                  variants={itemVariants}
                  animate={isOther ? {
                    opacity: 0,
                    y: -60,
                    scale: 0.9,
                    transition: { duration: 0.4, ease: "easeInOut" }
                  } : isSelected ? {
                    scale: 1.1,
                    transition: { duration: 0.3 }
                  } : undefined}
                  className="flex flex-col items-center"
                >
                  <motion.button
                    whileHover={!selectedOccasion ? { scale: 1.05, y: -4 } : undefined}
                    whileTap={!selectedOccasion ? { scale: 0.95 } : undefined}
                    onClick={() => !selectedOccasion && handleOccasionClick(occasion.label)}
                    className={`relative w-full aspect-square rounded-xl overflow-hidden transition-all duration-300 flex flex-col items-center justify-center gap-2 ${
                      isSelected 
                        ? (isLight ? "bg-black" : "bg-white") 
                        : selectedOccasion 
                          ? (isLight ? "bg-white" : "bg-[#1a1a1a]")
                          : (isLight ? "bg-white ring-1 ring-black/10 hover:ring-black/30" : "bg-[#1a1a1a] ring-1 ring-white/20 hover:ring-white/40")
                    }`}
                    data-testid={`occasion-${occasion.id}`}
                  >
                    <IconComponent 
                      className={`w-6 h-6 md:w-7 md:h-7 ${
                        isSelected ? (isLight ? "text-white" : "text-black") : (isLight ? "text-black" : "text-white")
                      }`} 
                    />
                    <span 
                      className={`text-[13px] md:text-[15px] font-medium founders-grotesk ${
                        isSelected ? (isLight ? "text-white" : "text-black") : (isLight ? "text-black" : "text-white")
                      }`}
                    >
                      {occasion.label}
                    </span>
                  </motion.button>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="custom-form"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.4 }}
            className="w-full max-w-md space-y-4"
          >
            <div className="space-y-2">
              <label className="text-sm text-[#888] founders-grotesk">Event Type</label>
              <Input
                value={customEventType}
                onChange={(e) => setCustomEventType(e.target.value)}
                placeholder="e.g., Graduation, Wedding, Reunion..."
                className="h-14 bg-[#1a1a1a] border-[#333] text-white text-lg founders-grotesk placeholder:text-[#555]"
                data-testid="input-custom-event-type"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-[#888] founders-grotesk">Event Title (optional)</label>
              <Input
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., Class of 2025, Forever & Always..."
                className="h-14 bg-[#1a1a1a] border-[#333] text-white text-lg founders-grotesk placeholder:text-[#555]"
                data-testid="input-custom-title"
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowCustomInput(false);
                  setCustomEventType("");
                  setCustomTitle("");
                }}
                className="flex-1 h-12 bg-transparent border-[#333] text-white hover:bg-[#1a1a1a] founders-grotesk"
                data-testid="button-custom-back"
              >
                Back
              </Button>
              <Button
                onClick={handleCustomSubmit}
                disabled={!customEventType.trim()}
                className="flex-1 h-12 bg-white text-black hover:bg-white/90 founders-grotesk disabled:opacity-50"
                data-testid="button-custom-continue"
              >
                Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
