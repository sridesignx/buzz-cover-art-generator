import { useRef, useEffect, useState, type KeyboardEvent, forwardRef, useImperativeHandle } from "react";
import { Loader2, Calendar, Clock } from "lucide-react";
import { downloadCanvasImage } from "@/lib/canvas-utils";
import { layoutTemplates, type LayoutTemplate } from "@/lib/layout-templates";
import { getFontFamily, loadFont } from "@/lib/fonts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import AnimatedCover from "./animated-cover";

// Helper to calculate luminance from hex color (returns 0-255)
function getLuminance(hexColor: string): number {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Helper to draw logo as solid color using CSS filters (preserves anti-aliasing)
function drawSolidColorLogo(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  color: 'black' | 'white'
) {
  // Save current context state
  ctx.save();
  
  // Apply CSS filter to convert logo to solid color
  // brightness(0) makes everything black, invert(1) flips to white
  if (color === 'black') {
    ctx.filter = 'brightness(0)';
  } else {
    ctx.filter = 'brightness(0) invert(1)';
  }
  
  // Draw logo with filter applied - anti-aliasing is preserved
  ctx.drawImage(logo, x, y, width, height);
  
  // Restore context state (removes filter for subsequent draws)
  ctx.restore();
}

export interface CoverPreviewRef {
  getCanvas: () => HTMLCanvasElement | null;
}

interface CoverPreviewProps {
  imageUrl: string;
  title: string;
  isGenerating: boolean;
  selectedStyle: "photographic" | "gradient" | "solid" | "ai" | "animated" | null;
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
    animationPresetId?: string;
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
  onDateChange?: (newDate: string) => void;
  onTimeChange?: (newTime: string) => void;
  onVenueChange?: (newVenue: string) => void;
  layout?: LayoutTemplate;
  aspectRatio?: '1:1' | '9:16';
  onDrawComplete?: () => void;
}

const CoverPreview = forwardRef<CoverPreviewRef, CoverPreviewProps>(({ 
  imageUrl, title, isGenerating, selectedStyle, settings, videoUrl, showVideo = false, 
  onImageLoaded, onTitleChange, fontSize = 40, logoUrl,
  eventDate = "", eventTime = "", eventVenue = "",
  onDateChange, onTimeChange, onVenueChange,
  layout = layoutTemplates.topLeft,
  aspectRatio = '1:1',
  onDrawComplete
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current
  }));

  const imageRef = useRef<HTMLImageElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const editableRef = useRef<HTMLDivElement>(null);
  const venueRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingVenue, setIsEditingVenue] = useState(false);
  const [titleBottomOffset, setTitleBottomOffset] = useState(0);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  // Sync editable overlay content when title prop changes (but not while editing)
  useEffect(() => {
    if (!isEditing && editableRef.current) {
      editableRef.current.innerText = title;
    }
  }, [title, isEditing]);

  // Track title element's bottom position for date/time placement
  useEffect(() => {
    const updateTitleBottom = () => {
      if (editableRef.current && containerRef.current) {
        const containerRect = containerRef.current.getBoundingClientRect();
        const titleRect = editableRef.current.getBoundingClientRect();
        // Calculate the bottom of title as percentage of container height plus small gap
        const bottomPercent = ((titleRect.bottom - containerRect.top) / containerRect.height) * 100;
        setTitleBottomOffset(bottomPercent + 2); // Add 2% gap
      }
    };
    
    updateTitleBottom();
    // Update on resize
    window.addEventListener('resize', updateTitleBottom);
    return () => window.removeEventListener('resize', updateTitleBottom);
  }, [title, fontSize]);


  // Sync venue overlay
  useEffect(() => {
    if (!isEditingVenue && venueRef.current) {
      venueRef.current.innerText = eventVenue;
    }
  }, [eventVenue, isEditingVenue]);

  // Preload selected font
  useEffect(() => {
    if (settings.fontId && settings.fontId !== 'founders-grotesk') {
      loadFont(settings.fontId);
    }
  }, [settings.fontId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateCanvas = () => {
      try {
        // Get device pixel ratio for crisp rendering on high-DPI displays
        const dpr = window.devicePixelRatio || 1;
        
        // Get the actual size of the canvas container
        const rect = canvas.getBoundingClientRect();
        const displaySize = Math.min(rect.width, rect.height) || 338;
        
        // Set actual canvas size in memory (scaled up for high-DPI)
        canvas.width = displaySize * dpr;
        canvas.height = displaySize * dpr;
        
        // Scale the canvas back down using CSS to fill container
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        
        // Scale the drawing context so everything draws at the correct size
        ctx.scale(dpr, dpr);
        
        // Enable text antialiasing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Clear canvas first
        ctx.clearRect(0, 0, displaySize, displaySize);

        // Draw background based on selected style
        if (selectedStyle === null) {
          // No background selected, just clear canvas (transparent)
          // Canvas is already cleared above
        } else if (selectedStyle === "gradient") {
          // Create gradient background
          const gradient = ctx.createLinearGradient(0, 0, displaySize, displaySize);
          gradient.addColorStop(0, settings.gradientColor1);
          gradient.addColorStop(1, settings.gradientColor2);
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, displaySize, displaySize);
        } else if (selectedStyle === "solid") {
          // Create solid color background
          ctx.fillStyle = settings.solidColor1;
          ctx.fillRect(0, 0, displaySize, displaySize);
        } else if (selectedStyle === "photographic" || selectedStyle === "ai") {
          // Draw image or placeholder for photographic/AI style
          if (imageUrl && image.complete && image.naturalWidth > 0) {
            // Calculate scaling for object-cover behavior (crop to fit while maintaining aspect ratio)
            const imgAspect = image.naturalWidth / image.naturalHeight;
            const canvasAspect = 1; // Canvas is always square
            
            let drawWidth, drawHeight, offsetX, offsetY;
            
            if (imgAspect > canvasAspect) {
              // Image is wider than canvas - fit height, crop width
              drawHeight = displaySize;
              drawWidth = drawHeight * imgAspect;
              offsetX = -(drawWidth - displaySize) / 2;
              offsetY = 0;
            } else {
              // Image is taller than canvas - fit width, crop height
              drawWidth = displaySize;
              drawHeight = drawWidth / imgAspect;
              offsetX = 0;
              offsetY = -(drawHeight - displaySize) / 2;
            }
            
            ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
          } else {
            // Fill with placeholder color
            ctx.fillStyle = '#D9D9D9';
            ctx.fillRect(0, 0, displaySize, displaySize);
          }
        }

        // Draw logo if present (converted to solid black or white based on background)
        const logo = logoRef.current;
        if (logoUrl && logo && logo.complete && logo.naturalWidth > 0) {
          const logoMaxSize = displaySize * 0.10; // 10% of canvas size
          const logoAspect = logo.naturalWidth / logo.naturalHeight;
          let logoWidth, logoHeight;
          
          if (logoAspect > 1) {
            logoWidth = logoMaxSize;
            logoHeight = logoMaxSize / logoAspect;
          } else {
            logoHeight = logoMaxSize;
            logoWidth = logoMaxSize * logoAspect;
          }
          
          const margin = displaySize * 0.07;
          
          if (selectedStyle === "solid") {
            // Determine logo color based on background luminance
            const bgLuminance = getLuminance(settings.solidColor1);
            const logoColor = bgLuminance < 128 ? 'white' : 'black';
            
            // Bottom-right for solid style
            const logoX = displaySize - margin - logoWidth;
            const logoY = displaySize - margin - logoHeight;
            drawSolidColorLogo(ctx, logo, logoX, logoY, logoWidth, logoHeight, logoColor);
          } else if (selectedStyle === "photographic" || selectedStyle === "ai") {
            // White logo for photo/AI - bottom-right same as solid style
            const logoX = displaySize - margin - logoWidth;
            const logoY = displaySize - margin - logoHeight;
            drawSolidColorLogo(ctx, logo, logoX, logoY, logoWidth, logoHeight, 'white');
          }
        }

        // Title is rendered by the HTML overlay, not on canvas
        // Canvas only draws background/image
      } catch (error) {
        console.error('Canvas drawing error:', error);
        // Fallback: show gray background
        const rect = canvas.getBoundingClientRect();
        const fallbackSize = Math.min(rect.width, rect.height) || 338;
        ctx.fillStyle = '#D9D9D9';
        ctx.fillRect(0, 0, fallbackSize, fallbackSize);
      }
    };

    const handleImageLoad = () => {
      updateCanvas();
      onImageLoaded?.();
      onDrawComplete?.();
    };

    const handleImageError = () => {
      console.error('Image failed to load:', imageUrl);
      // Still update canvas to show title overlay
      updateCanvas();
      onImageLoaded?.();
      onDrawComplete?.();
    };

    image.onload = handleImageLoad;
    image.onerror = handleImageError;
    
    // If image is already loaded, update immediately
    if (image.complete) {
      updateCanvas();
      onImageLoaded?.();
      onDrawComplete?.();
    } else if (!imageUrl) {
      // If no image URL, update immediately (solid/gradient)
      updateCanvas();
      onDrawComplete?.();
    }

    // Add resize listener to keep canvas responsive
    const handleResize = () => {
      updateCanvas();
    };

    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [imageUrl, selectedStyle, settings, logoUrl, onDrawComplete]);

  // Expose download function to parent - creates separate canvas to avoid affecting display
  useEffect(() => {
    (window as any).downloadCover = () => {
      if (videoUrl) {
        // Download video
        const link = document.createElement('a');
        link.href = videoUrl;
        link.download = `animated-cover-${title.replace(/\s+/g, '-').toLowerCase()}.mp4`;
        link.click();
        return;
      }
      
      const image = imageRef.current;
      const logo = logoRef.current;
      
      // Create a separate off-screen canvas for download (1080x1080 for high quality)
      const downloadCanvas = document.createElement('canvas');
      const downloadSize = 1080;
      downloadCanvas.width = downloadSize;
      downloadCanvas.height = downloadSize;
      
      const ctx = downloadCanvas.getContext('2d');
      if (!ctx) return;
      
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // Draw background based on selected style
      if (selectedStyle === null) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, downloadSize, downloadSize);
      } else if (selectedStyle === "gradient") {
        const gradient = ctx.createLinearGradient(0, 0, downloadSize, downloadSize);
        gradient.addColorStop(0, settings.gradientColor1);
        gradient.addColorStop(1, settings.gradientColor2);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, downloadSize, downloadSize);
      } else if (selectedStyle === "solid") {
        ctx.fillStyle = settings.solidColor1;
        ctx.fillRect(0, 0, downloadSize, downloadSize);
      } else if ((selectedStyle === "photographic" || selectedStyle === "ai") && image && image.complete && image.naturalWidth > 0) {
        // Draw image with object-cover behavior
        const imgAspect = image.naturalWidth / image.naturalHeight;
        let drawWidth, drawHeight, offsetX, offsetY;
        
        if (imgAspect > 1) {
          drawHeight = downloadSize;
          drawWidth = drawHeight * imgAspect;
          offsetX = -(drawWidth - downloadSize) / 2;
          offsetY = 0;
        } else {
          drawWidth = downloadSize;
          drawHeight = drawWidth / imgAspect;
          offsetX = 0;
          offsetY = -(drawHeight - downloadSize) / 2;
        }
        
        ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
        
        // Draw uniform scrim overlay for better text readability
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(0, 0, downloadSize, downloadSize);
      }
      
      // Draw logo if present
      if (logoUrl && logo && logo.complete && logo.naturalWidth > 0) {
        const logoMaxSize = downloadSize * 0.10;
        const logoAspect = logo.naturalWidth / logo.naturalHeight;
        let logoWidth, logoHeight;
        
        if (logoAspect > 1) {
          logoWidth = logoMaxSize;
          logoHeight = logoMaxSize / logoAspect;
        } else {
          logoHeight = logoMaxSize;
          logoWidth = logoMaxSize * logoAspect;
        }
        
        const margin = downloadSize * 0.07;
        
        if (selectedStyle === "solid") {
          const bgLuminance = getLuminance(settings.solidColor1);
          const logoColor = bgLuminance < 128 ? 'white' : 'black';
          const logoX = downloadSize - margin - logoWidth;
          const logoY = downloadSize - margin - logoHeight;
          drawSolidColorLogo(ctx, logo, logoX, logoY, logoWidth, logoHeight, logoColor);
        } else if (selectedStyle === "photographic" || selectedStyle === "ai") {
          // Bottom-right same as solid style
          const logoX = downloadSize - margin - logoWidth;
          const logoY = downloadSize - margin - logoHeight;
          drawSolidColorLogo(ctx, logo, logoX, logoY, logoWidth, logoHeight, 'white');
        }
      }
      
      // Calculate font sizes scaled for 1080px output
      const scaleFactor = downloadSize / 338; // Base display size
      const scaledFontSize = fontSize * scaleFactor;
      const margin = downloadSize * 0.07;
      const textColor = selectedStyle === null ? '#161719' : settings.textColor;
      
      // Helper to convert percentage to pixels
      const percentToPx = (percent: string | undefined) => {
        if (!percent || percent === 'auto') return null;
        return (parseFloat(percent) / 100) * downloadSize;
      };
      
      // Get x position based on layout alignment
      const getTextX = (align: 'left' | 'center' | 'right') => {
        if (align === 'center') return downloadSize / 2;
        if (align === 'right') return downloadSize - margin;
        return margin;
      };
      
      // Draw title with word wrap
      ctx.fillStyle = textColor;
      const fontFamily = getFontFamily(settings.fontId);
      ctx.font = `700 ${scaledFontSize}px ${fontFamily}`;
      ctx.textAlign = layout.title.textAlign;
      
      const displayTitle = settings.textUppercase ? title.toUpperCase() : title;
      const words = displayTitle.split(' ');
      // Use layout's maxWidth percentage for text wrapping
      const layoutMaxWidthPercent = parseFloat(layout.title.maxWidth) / 100;
      const maxWidth = downloadSize * layoutMaxWidthPercent;
      const lineHeight = scaledFontSize * 0.9;
      let line = '';
      
      // Calculate starting Y position based on layout
      const titleTop = percentToPx(layout.title.top);
      const titleBottom = percentToPx(layout.title.bottom);
      let y = titleTop !== null ? titleTop + scaledFontSize : margin + scaledFontSize;
      
      // If bottom-positioned, we need to calculate from bottom
      if (titleBottom !== null && titleTop === null) {
        // Estimate number of lines first
        let tempLine = '';
        let lineCount = 1;
        for (let n = 0; n < words.length; n++) {
          const testLine = tempLine + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && n > 0) {
            lineCount++;
            tempLine = words[n] + ' ';
          } else {
            tempLine = testLine;
          }
        }
        y = downloadSize - titleBottom - (lineCount - 1) * lineHeight;
      }
      
      const titleStartY = y;
      const titleX = getTextX(layout.title.textAlign);
      
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        
        if (metrics.width > maxWidth && n > 0) {
          ctx.fillText(line.trim(), titleX, y);
          line = words[n] + ' ';
          y += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line.trim(), titleX, y);
      
      // Draw date/time
      const dateTimeText = [eventDate, eventTime].filter(Boolean).join(" · ");
      if (dateTimeText) {
        ctx.font = `500 ${scaledFontSize * 0.5}px ${fontFamily}`;
        ctx.textAlign = layout.dateTime.textAlign;
        const dateTimeX = getTextX(layout.dateTime.textAlign);
        
        // Position below title or at specified bottom
        const dateTimeBottom = percentToPx(layout.dateTime.bottom);
        const dateTimeY = dateTimeBottom !== null 
          ? downloadSize - dateTimeBottom 
          : y + lineHeight * 0.8;
        ctx.fillText(dateTimeText, dateTimeX, dateTimeY);
      }
      
      // Draw venue
      if (eventVenue) {
        ctx.font = `500 ${scaledFontSize * 0.5}px ${fontFamily}`;
        ctx.textAlign = layout.venue.textAlign;
        const venueX = getTextX(layout.venue.textAlign);
        const venueBottom = percentToPx(layout.venue.bottom) || margin;
        const venueY = downloadSize - venueBottom;
        ctx.fillText(eventVenue, venueX, venueY);
      }
      
      downloadCanvasImage(downloadCanvas, `cover-art-${title.replace(/\s+/g, '-').toLowerCase()}.png`);
    };
    return () => {
      delete (window as any).downloadCover;
    };
  }, [title, videoUrl, selectedStyle, fontSize, settings, logoUrl, eventDate, eventTime, eventVenue, layout]);

  const handleTitleClick = () => {
    if (!onTitleChange || isGenerating || (videoUrl && showVideo)) return;
    setIsEditing(true);
    // Focus immediately within the same user gesture for mobile keyboard support
    if (editableRef.current) {
      editableRef.current.focus();
      // Select all text for easy replacement
      const range = document.createRange();
      range.selectNodeContents(editableRef.current);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
  };

  const handleTitleBlur = () => {
    setIsEditing(false);
    if (editableRef.current && onTitleChange) {
      const newTitle = editableRef.current.innerText.trim() || title;
      onTitleChange(newTitle);
    }
  };


  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      editableRef.current?.blur();
    }
    if (e.key === 'Escape') {
      setIsEditing(false);
      if (editableRef.current) {
        editableRef.current.innerText = title;
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full bg-[#1a1a1a] rounded-2xl overflow-hidden ${aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'}`}>
      
      {selectedStyle === 'animated' ? (
        <AnimatedCover
          presetId={settings.animationPresetId || 'kinetic'}
          title={title}
          date={eventDate}
          venue={eventVenue}
          primaryColor={settings.textColor}
          backgroundColor={settings.solidColor1}
          fontId={settings.fontId}
        />
      ) : (
        <>
          {/* Hidden image for canvas rendering */}
          <img
            ref={imageRef}
            src={imageUrl}
            alt=""
            className="hidden"
          />
          
          {/* Hidden logo for canvas rendering */}
          {logoUrl && (
            <img
              ref={logoRef}
              src={logoUrl}
              alt=""
              className="hidden"
              onLoad={() => {
                const canvas = canvasRef.current;
                if (canvas) {
                  const ctx = canvas.getContext('2d');
                  if (ctx) {
                    const event = new Event('resize');
                    window.dispatchEvent(event);
                  }
                }
              }}
            />
          )}
          
          {/* Video player for animated covers */}
          {videoUrl && showVideo && (
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full h-full object-cover"
              autoPlay
              loop
              muted
              playsInline
            />
          )}
          
          {/* Canvas for preview and download */}
          {!(videoUrl && showVideo) && (
            <canvas
              ref={canvasRef}
              className="w-full h-full object-cover"
              width={1024}
              height={aspectRatio === '9:16' ? 1820 : 1024}
              style={{ display: isGenerating ? 'none' : 'block' }}
            />
          )}

          {/* Uniform scrim overlay for photographic/AI styles - helps text readability */}
          {!(videoUrl && showVideo) && !isGenerating && (selectedStyle === 'photographic' || selectedStyle === 'ai') && (
            <div 
              className="absolute inset-0 pointer-events-none bg-black/20"
            />
          )}
        </>
      )}

      {/* Title overlay - single editable component */}
      {selectedStyle !== 'animated' && !(videoUrl && showVideo) && !isGenerating && (
        <div
          ref={editableRef}
          contentEditable={!!onTitleChange}
          suppressContentEditableWarning
          onClick={handleTitleClick}
          onBlur={handleTitleBlur}
          onKeyDown={handleKeyDown}
          className={`absolute ${
            onTitleChange ? 'cursor-text' : ''
          } ${isEditing ? 'ring-2 ring-white ring-opacity-50 rounded bg-black/10' : ''}`}
          style={{
            top: layout.title.top && layout.title.top !== 'auto' ? layout.title.top : undefined,
            bottom: layout.title.bottom && layout.title.bottom !== 'auto' ? layout.title.bottom : undefined,
            left: layout.title.textAlign === 'center' ? '50%' : layout.title.left,
            right: layout.title.textAlign === 'right' ? layout.title.right : undefined,
            transform: layout.title.textAlign === 'center' ? 'translateX(-50%)' : undefined,
            width: layout.title.textAlign === 'center' ? layout.title.maxWidth : undefined,
            maxWidth: layout.title.textAlign !== 'center' ? layout.title.maxWidth : undefined,
            textAlign: layout.title.textAlign,
            fontFamily: getFontFamily(settings.fontId),
            fontSize: `${fontSize}px`,
            fontWeight: 700,
            lineHeight: 0.9,
            letterSpacing: '-0.02em',
            color: selectedStyle === null ? '#161719' : settings.textColor,
            wordBreak: 'break-word',
            outline: 'none',
            caretColor: selectedStyle === null ? '#161719' : settings.textColor,
            textTransform: settings.textUppercase ? 'uppercase' : 'none',
          }}
          data-testid="title-overlay"
        >
          {title}
        </div>
      )}

      {/* Date/Time overlay - below title at 50% font size */}
      {!(videoUrl && showVideo) && !isGenerating && (eventDate || eventTime) && (
        <div
          className="absolute flex gap-2"
          style={{
            top: layout.dateTime.top === 'auto' 
              ? (titleBottomOffset > 0 ? `${titleBottomOffset}%` : '30%')
              : layout.dateTime.top,
            bottom: layout.dateTime.bottom && layout.dateTime.bottom !== 'auto' ? layout.dateTime.bottom : undefined,
            left: layout.dateTime.textAlign === 'center' ? '50%' : layout.dateTime.left,
            right: layout.dateTime.textAlign === 'right' ? layout.dateTime.right : undefined,
            transform: layout.dateTime.textAlign === 'center' ? 'translateX(-50%)' : undefined,
            width: layout.dateTime.textAlign === 'center' ? layout.dateTime.maxWidth : undefined,
            maxWidth: layout.dateTime.textAlign !== 'center' ? layout.dateTime.maxWidth : undefined,
            textAlign: layout.dateTime.textAlign,
            fontFamily: getFontFamily(settings.fontId),
            fontSize: `${fontSize * 0.5}px`,
            fontWeight: 500,
            lineHeight: 1.2,
            letterSpacing: '-0.01em',
            color: selectedStyle === null ? '#161719' : settings.textColor,
          }}
          data-testid="datetime-overlay"
        >
          {eventDate && (
            <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
              <PopoverTrigger asChild>
                <span 
                  className="cursor-pointer hover:opacity-70 active:opacity-50 transition-opacity"
                  data-testid="date-tap-target"
                >
                  {eventDate}
                </span>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    if (date && onDateChange) {
                      setSelectedDate(date);
                      const formatted = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                      onDateChange(formatted);
                      setDatePickerOpen(false);
                    }
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          )}
          {eventDate && eventTime && <span>·</span>}
          {eventTime && (
            <Popover open={timePickerOpen} onOpenChange={setTimePickerOpen}>
              <PopoverTrigger asChild>
                <span 
                  className="cursor-pointer hover:opacity-70 active:opacity-50 transition-opacity"
                  data-testid="time-tap-target"
                >
                  {eventTime}
                </span>
              </PopoverTrigger>
              <PopoverContent className="w-48 p-2" align="start">
                <div className="grid grid-cols-4 gap-1">
                  {[6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5].map((hour) => (
                    <Button
                      key={hour}
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => {
                        if (onTimeChange) {
                          const ampm = hour < 6 || hour === 12 ? 'PM' : (hour >= 6 && hour < 12 ? 'AM' : 'PM');
                          const displayHour = hour;
                          onTimeChange(`${displayHour}:00 ${ampm}`);
                          setTimePickerOpen(false);
                        }
                      }}
                    >
                      {hour}:00
                    </Button>
                  ))}
                </div>
                <div className="flex gap-1 mt-2 border-t pt-2">
                  <Button
                    variant={eventTime?.includes('AM') ? 'default' : 'outline'}
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => {
                      if (onTimeChange && eventTime) {
                        onTimeChange(eventTime.replace('PM', 'AM'));
                        setTimePickerOpen(false);
                      }
                    }}
                  >
                    AM
                  </Button>
                  <Button
                    variant={eventTime?.includes('PM') ? 'default' : 'outline'}
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => {
                      if (onTimeChange && eventTime) {
                        onTimeChange(eventTime.replace('AM', 'PM'));
                        setTimePickerOpen(false);
                      }
                    }}
                  >
                    PM
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      )}

      {/* Venue overlay - bottom left at 50% font size */}
      {selectedStyle !== 'animated' && !(videoUrl && showVideo) && !isGenerating && eventVenue && (
        <div
          ref={venueRef}
          contentEditable={!!onVenueChange}
          suppressContentEditableWarning
          onClick={() => {
            if (onVenueChange) {
              setIsEditingVenue(true);
              // Focus immediately within the same user gesture for mobile keyboard support
              if (venueRef.current) {
                venueRef.current.focus();
                const range = document.createRange();
                range.selectNodeContents(venueRef.current);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
              }
            }
          }}
          onBlur={() => {
            setIsEditingVenue(false);
            if (venueRef.current && onVenueChange) {
              onVenueChange(venueRef.current.innerText.trim());
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              venueRef.current?.blur();
            }
            if (e.key === 'Escape') {
              setIsEditingVenue(false);
              if (venueRef.current) {
                venueRef.current.innerText = eventVenue;
              }
            }
          }}
          className={`absolute ${
            onVenueChange ? 'cursor-text' : ''
          } ${isEditingVenue ? 'ring-2 ring-white ring-opacity-50 rounded bg-black/10' : ''}`}
          style={{
            top: layout.venue.top,
            bottom: layout.venue.bottom,
            left: layout.venue.textAlign === 'center' ? '50%' : layout.venue.left,
            right: layout.venue.textAlign === 'right' ? layout.venue.right : undefined,
            transform: layout.venue.textAlign === 'center' ? 'translateX(-50%)' : undefined,
            width: layout.venue.textAlign === 'center' ? layout.venue.maxWidth : undefined,
            maxWidth: layout.venue.textAlign !== 'center' ? layout.venue.maxWidth : undefined,
            textAlign: layout.venue.textAlign,
            fontFamily: getFontFamily(settings.fontId),
            fontSize: `${fontSize * 0.5}px`,
            fontWeight: 500,
            lineHeight: 1.2,
            letterSpacing: '-0.01em',
            color: selectedStyle === null ? '#161719' : settings.textColor,
            wordBreak: 'break-word',
            outline: 'none',
            caretColor: selectedStyle === null ? '#161719' : settings.textColor,
          }}
          data-testid="venue-overlay"
        >
          {eventVenue}
        </div>
      )}

      {/* Loading overlay */}
      {isGenerating && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-2xl">
          <Loader2 className="w-10 h-10 text-white animate-spin" />
        </div>
      )}
    </div>
  );
});

export default CoverPreview;
