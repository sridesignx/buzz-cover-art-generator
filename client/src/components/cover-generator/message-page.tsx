import { getFontFamily } from "@/lib/fonts";
import { getMessageTemplate, type MessageTone } from "@/lib/message-templates";
import { useEffect } from "react";

// Helper for button text contrast
function getContrastYIQ(hexcolor: string) {
  hexcolor = hexcolor.replace("#", "");
  var r = parseInt(hexcolor.substr(0, 2), 16);
  var g = parseInt(hexcolor.substr(2, 2), 16);
  var b = parseInt(hexcolor.substr(4, 2), 16);
  var yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return (yiq >= 128) ? 'black' : 'white';
}

interface MessagePageProps {
  additionalInfo?: string;
  settings: {
    solidColor1: string;
    textColor: string;
    fontId: string;
    theme: "dark" | "light";
    messageColorMode?: 'theme' | 'cover' | 'contrast';
    messageAlign?: 'left' | 'center' | 'right';
    gradientColor1?: string;
    gradientColor2?: string;
    gradientDirection?: string;
  };
  selectedStyle: "photographic" | "gradient" | "solid" | "ai" | null;
  onAdditionalInfoChange?: (info: string) => void;
  eventType?: string;
  messageTone?: MessageTone;
  onMessageToneChange?: (tone: MessageTone) => void;
}

export default function MessagePage({
  additionalInfo = "",
  settings,
  selectedStyle,
  onAdditionalInfoChange,
  eventType,
  messageTone,
  onMessageToneChange,
}: MessagePageProps) {
  const isLight = settings.theme === 'light';
  const messageColorMode = settings.messageColorMode || 'theme';
  
  let bgColor = '';
  let bgGradient = '';
  let textColor = '';
  const isPhoto = selectedStyle === 'photographic' || selectedStyle === 'ai';
  const isGradient = selectedStyle === 'gradient';

  if (messageColorMode === 'theme') {
    bgColor = isLight ? '#ffffff' : '#1a1a1a';
    textColor = isLight ? '#000000' : '#ffffff';
  } else if (messageColorMode === 'cover') {
    if (isPhoto) {
       bgColor = isLight ? '#ffffff' : '#1a1a1a';
       textColor = settings.textColor;
    } else if (isGradient && settings.gradientColor1 && settings.gradientColor2) {
       const directionMap: Record<string, string> = {
            north: 'to top',
            northeast: 'to top right',
            east: 'to right',
            southeast: 'to bottom right',
            south: 'to bottom',
            southwest: 'to bottom left',
            west: 'to left',
            northwest: 'to top left',
       };
       const cssDir = directionMap[settings.gradientDirection || 'south'] || 'to bottom';
       bgGradient = `linear-gradient(${cssDir}, ${settings.gradientColor1}, ${settings.gradientColor2})`;
       textColor = settings.textColor;
    } else {
       bgColor = settings.solidColor1;
       textColor = settings.textColor;
    }
  } else { // contrast
    if (isPhoto) {
       bgColor = settings.textColor;
       textColor = getContrastYIQ(settings.textColor);
    } else if (isGradient) {
       bgColor = settings.textColor;
       textColor = settings.gradientColor1 || settings.solidColor1;
    } else {
       bgColor = settings.textColor;
       textColor = settings.solidColor1;
    }
  }

  // RSVP Button colors
  // Use text color for button to maintain theme consistency
  const buttonColor = textColor;
    
  const buttonTextColor = getContrastYIQ(buttonColor);

  // Auto-fill template on mount if empty
  useEffect(() => {
    if (!additionalInfo && eventType && messageTone) {
      onAdditionalInfoChange?.(getMessageTemplate(eventType, messageTone));
    }
  }, []);

  return (
    <div className="w-full h-full relative group">
      <div 
        className="w-full h-full rounded-2xl overflow-hidden flex flex-col relative"
        style={{ 
          backgroundColor: bgColor,
          backgroundImage: bgGradient || undefined
        }}
      >
        <div className="flex-1 w-full p-6 flex flex-col">
          <textarea
            value={additionalInfo}
            onChange={(e) => onAdditionalInfoChange?.(e.target.value)}
            placeholder="Write your message here..."
            className="w-full flex-1 bg-transparent border-0 resize-none outline-none placeholder:opacity-40"
            style={{ 
              color: textColor, 
              fontFamily: getFontFamily(settings.fontId),
              fontSize: '18px',
              lineHeight: 1.8,
              letterSpacing: '0.02em',
              textAlign: settings.messageAlign || 'center',
            }}
            data-testid="message-page-text"
          />
          
          {/* RSVP Button */}
          <div className="mt-4 flex justify-center">
            <button
              className="px-8 py-3 rounded-full font-bold text-sm tracking-wide transition-transform active:scale-95 shadow-lg"
              style={{ 
                backgroundColor: buttonColor,
                color: buttonTextColor,
                fontFamily: getFontFamily(settings.fontId),
              }}
            >
              RSVP
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
