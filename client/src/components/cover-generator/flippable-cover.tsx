import { useRef, useState } from "react";
import { motion } from "framer-motion";
import CoverPreview from "./cover-preview";
import MessagePage from "./message-page";
import type { LayoutTemplate } from "@/lib/layout-templates";
import type { MessageTone } from "@/lib/message-templates";
import { getFontFamily } from "@/lib/fonts";

interface FlippableCoverProps {
  imageUrl: string;
  title: string;
  isGenerating: boolean;
  selectedStyle: "photographic" | "gradient" | "solid" | "ai" | null;
  settings: {
    gradientColor1: string;
    gradientColor2: string;
    gradientDirection: string;
    solidColor1: string;
    solidColor2: string;
    solidPattern: string;
    visualStyleDescriptor: string;
    textColor: string;
    textUppercase: boolean;
    fontId: string;
    theme: "dark" | "light";
    messageColorMode?: 'theme' | 'cover' | 'contrast';
    messageAlign?: 'left' | 'center' | 'right';
  };
  videoUrl?: string;
  showVideo?: boolean;
  onImageLoaded?: () => void;
  onTitleChange?: (newTitle: string) => void;
  fontSize?: number;
  logoUrl?: string;
  eventDate?: string;
  eventTime?: string;
  eventVenue?: string;
  eventType?: string;
  onDateChange?: (newDate: string) => void;
  onTimeChange?: (newTime: string) => void;
  onVenueChange?: (newVenue: string) => void;
  layout?: LayoutTemplate;
  isFlipped?: boolean;
  additionalInfo?: string;
  onAdditionalInfoChange?: (info: string) => void;
  hoverRotation?: number;
  aspectRatio?: '1:1' | '9:16';
  eventType?: string;
  messageTone?: MessageTone;
  onMessageToneChange?: (tone: MessageTone) => void;
}

export default function FlippableCover(props: FlippableCoverProps) {
  const {
    settings,
    selectedStyle,
    isFlipped = false,
    additionalInfo = "",
    onAdditionalInfoChange,
    hoverRotation = 0,
    aspectRatio = '1:1',
    eventType,
    messageTone,
    onMessageToneChange,
  } = props;

  return (
    <div 
      className={`relative w-full ${aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'}`}
      style={{ perspective: "1200px" }}
    >
      <motion.div
        className="relative w-full h-full"
        style={{ 
          transformStyle: "preserve-3d",
        }}
        animate={{ rotateY: isFlipped ? 180 : hoverRotation }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
      >
        {/* Front Face - Cover Preview */}
        <div 
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{ 
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
        >
          <CoverPreview {...props} />
        </div>

        {/* Back Face - Message Page */}
        <div 
          className="absolute inset-0"
          style={{ 
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          <MessagePage
            additionalInfo={additionalInfo}
            onAdditionalInfoChange={onAdditionalInfoChange}
            settings={settings}
            selectedStyle={selectedStyle}
            eventType={eventType}
            messageTone={messageTone}
            onMessageToneChange={onMessageToneChange}
          />
        </div>
      </motion.div>
    </div>
  );
}
