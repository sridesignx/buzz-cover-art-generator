import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { processImageForTextRemoval, isValidImageFile, resizeImageIfNeeded, fileToDataURL, pickBestTextColor } from "@/lib/image-processing";
import { gradientPresets, solidColorPresets } from "@/lib/style-presets";
import { ANIMATION_PRESETS } from "@/lib/animation-presets";
import { fontCatalog, getFontFamily, loadFont, ensureFontsReady, type FontOption } from "@/lib/fonts";
import { layoutTemplates, layoutTemplatesList, type LayoutTemplateId } from "@/lib/layout-templates";
import { getOccasionImage } from "@/lib/occasion-images";
import { useIsMobile } from "@/hooks/use-mobile";
import { getMessageTemplate, MESSAGE_TONES, type MessageTone } from "@/lib/message-templates";
import FlippableCover from "@/components/cover-generator/flippable-cover";
import MessagePage from "@/components/cover-generator/message-page";
import CoverPreview from "@/components/cover-generator/cover-preview";
import SettingsPanel from "@/components/cover-generator/settings-panel";
import ImageThumbnails from "@/components/cover-generator/image-thumbnails";
import { HeroLanding } from "@/components/cover-generator/hero-landing";
import { ArtworkStyleSection } from "@/components/cover-generator/artwork-style-section";
import { OccasionSection } from "@/components/cover-generator/occasion-section";
import HiddenRenderer, { type HiddenRendererRef } from "@/components/cover-generator/hidden-renderer";
import { ShareDialog } from "@/components/cover-generator/share-dialog";
import { FloatingPanel } from "@/components/cover-generator/floating-panel";
import { PhotoSourcePicker } from "@/components/cover-generator/photo-source-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Textarea } from "@/components/ui/textarea";
import { Download, Sparkles, Eraser, Upload, RefreshCw, Wand2, Dices, Loader2, SlidersHorizontal, PartyPopper, LayoutGrid, Palette, Image as ImageIcon, Info, Type, Check, ArrowDownToLine, ArrowUpFromLine, X, ArrowLeft, Pencil, AlignLeft, AlignCenter, AlignRight, ArrowUpLeft, ArrowUp, ArrowUpRight, ArrowDownLeft, ArrowDown, ArrowDownRight, Frame, Maximize, Minimize2, Maximize2 } from "lucide-react";

type PanelType = 'layout' | 'style' | 'logo' | 'font' | 'info' | 'tone' | null;

const LAYOUT_ICONS: Record<string, any> = {
  'topLeft': ArrowUpLeft,
  'topRight': ArrowUpRight,
  'bottomLeft': ArrowDownLeft,
  'bottomRight': ArrowDownRight,
  'centered': AlignCenter,
  'diagonal': Maximize2,
};

const EVENT_TYPES = [
  { id: "party", label: "Party" },
  { id: "birthday", label: "Birthday" },
  { id: "festival", label: "Festival" },
  { id: "playdate", label: "Playdate" },
  { id: "hike", label: "Hike" },
  { id: "movie", label: "Movie" },
  { id: "date", label: "Date" },
  { id: "concert", label: "Concert" },
] as const;

const EVENT_TITLE_PLACEHOLDERS: Record<string, string> = {
  "Party": "Night to Remember",
  "Birthday": "Another Year Wiser",
  "Festival": "Sounds of Summer",
  "Playdate": "Little Adventures",
  "Hike": "Trail & Tales",
  "Movie": "Popcorn & Chill",
  "Date": "Something Special",
  "Concert": "Live Under Stars",
};
import type { GenerateImageRequest, GenerateImageResponse, AnimateCoverRequest, AnimateCoverResponse, GenerateTitleRequest, GenerateTitleResponse } from "@shared/schema";

// Helper to format date based on selected format
function formatDate(date: Date | null, format: "long" | "medium" | "short" | "numeric"): string {
  if (!date) return "";
  
  const optionsMap: Record<string, Intl.DateTimeFormatOptions> = {
    long: { month: "long", day: "numeric", year: "numeric" },
    medium: { month: "short", day: "numeric", year: "numeric" },
    short: { month: "short", day: "numeric" },
    numeric: { month: "2-digit", day: "2-digit", year: "numeric" },
  };
  
  return date.toLocaleDateString("en-US", optionsMap[format]);
}

// Helper to format time in 12-hour format
function formatTime(time24: string): string {
  if (!time24) return "";
  const [hours, minutes] = time24.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, "0")} ${period}`;
}

// Helper to prettify identifiers into labels
const formatLabel = (id: string) =>
  id.replace(/([A-Z])/g, " $1").replace(/[-_]/g, " ").replace(/\s+/g, " ").trim().replace(/^./, (c) => c.toUpperCase());

// Helper to convert gradient preset to CSS background
const gradientToCSS = (gradient: { direction: string; stops: string[] }): string => {
  const directionMap: Record<string, string> = {
    north: 'to top',
    south: 'to bottom',
    east: 'to right',
    west: 'to left',
  };
  const cssDirection = directionMap[gradient.direction] || 'to bottom';
  return `linear-gradient(${cssDirection}, ${gradient.stops.join(', ')})`;
};

export default function CoverGenerator() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [eventTitle, setEventTitle] = useState("Night to Remember");
  const [fontSize, setFontSize] = useState(40);
  const [eventType, setEventType] = useState("Party");
  const [eventDate, setEventDate] = useState<Date | null>(new Date());
  const [eventTime, setEventTime] = useState("19:00");
  const [eventVenue, setEventVenue] = useState("Fort Mason Center");
  const [dateFormat, setDateFormat] = useState<"long" | "medium" | "short" | "numeric">("short");
  const [selectedLayout, setSelectedLayout] = useState<LayoutTemplateId>("topLeft");
  const [selectedStyle, setSelectedStyle] = useState<"photographic" | "gradient" | "solid" | "animated" | null>(null);
  const [selectedOccasion, setSelectedOccasion] = useState<string | null>(null);
  const [showStyleSection, setShowStyleSection] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const isMobile = useIsMobile();
  const [currentImageUrl, setCurrentImageUrl] = useState<string>("");
  const [messageTone, setMessageTone] = useState<MessageTone>('standard');
  const [colorCycleIndex, setColorCycleIndex] = useState(0);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [originalImageUrl, setOriginalImageUrl] = useState<string>("");
  const [processedImageUrl, setProcessedImageUrl] = useState<string>("");
  const [selectedImageType, setSelectedImageType] = useState<'original' | 'processed' | 'animated'>('original');
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>("");
  const [animatedVideoUrl, setAnimatedVideoUrl] = useState<string>("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [showTextRemovalDialog, setShowTextRemovalDialog] = useState(false);
  const [showAnimationDialog, setShowAnimationDialog] = useState(false);
  const [showAIGenerateDialog, setShowAIGenerateDialog] = useState(false);
  const [activePanel, setActivePanel] = useState<PanelType>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isHoveringInfoPill, setIsHoveringInfoPill] = useState(false);
  const [showMessagePage, setShowMessagePage] = useState(false);
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [textRemovalPrompt, setTextRemovalPrompt] = useState("");
  const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);
  const [animationPrompt, setAnimationPrompt] = useState("");
  const [aiGeneratePrompt, setAIGeneratePrompt] = useState("");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const hiddenRendererRef = useRef<HiddenRendererRef>(null);
  const [showCustomizeSection, setShowCustomizeSection] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [settings, setSettings] = useState({
    gradientColor1: "#FF6B6B",
    gradientColor2: "#4ECDC4",
    gradientDirection: "linear-gradient(45deg",
    solidColor1: "#D4E4C4",
    solidColor2: "#E74C3C",
    solidPattern: "solid",
    visualStyleDescriptor: "",
    textColor: "#E85D3B",
    textUppercase: true,
    fontId: "founders-grotesk",
    coverInfoStyle: "page" as "flip" | "page",
    theme: "light" as "dark" | "light",
    useMixedFonts: true,
    aspectRatio: '1:1' as '1:1' | '9:16',
    messageColorMode: 'theme' as 'theme' | 'cover' | 'contrast',
    messageAlign: 'center' as 'left' | 'center' | 'right',
    animationPresetId: 'kinetic',
  });

  const solidColorsArray = useMemo(() => Object.values(solidColorPresets), []);
  const gradientsArray = useMemo(() => Object.values(gradientPresets).map(g => g.stops), []);

  const { toast } = useToast();

  // Dynamically update Safari/mobile browser theme-color meta tag AND body background
  // Note: Safari blocks pure black (#000000) - use slightly off-black (#0a0a0a)
  // Safari uses body background for status bar color with viewport-fit=cover
  useEffect(() => {
    const themeColor = settings.theme === "light" ? "#f5f5f5" : "#0a0a0a";
    
    // Update meta theme-color
    let metaTag = document.querySelector('meta[name="theme-color"]');
    if (metaTag) {
      metaTag.setAttribute("content", themeColor);
    } else {
      metaTag = document.createElement("meta");
      metaTag.setAttribute("name", "theme-color");
      metaTag.setAttribute("content", themeColor);
      document.head.appendChild(metaTag);
    }
    
    // Update body background for Safari status bar compatibility
    document.documentElement.style.backgroundColor = themeColor;
    document.body.style.backgroundColor = themeColor;
  }, [settings.theme]);

  // Float pills above mobile keyboard using visualViewport API
  useEffect(() => {
    if (typeof window !== 'undefined' && window.visualViewport) {
      const handleResize = () => {
        const visualOffset = window.innerHeight - window.visualViewport!.height;
        // Add 10px buffer when keyboard is up to clear browser UI overlay
        const buffer = visualOffset > 100 ? 10 : 0;
        setKeyboardOffset(visualOffset > 100 ? visualOffset + buffer : 0);
      };
      window.visualViewport.addEventListener('resize', handleResize);
      return () => window.visualViewport?.removeEventListener('resize', handleResize);
    }
  }, []);

  // Reset active panel when switching between Cover and Message modes
  useEffect(() => {
    setActivePanel(null);
  }, [showMessagePage]);

  // Handle style selection with animation
  const handleStyleSelect = useCallback((style: "photographic" | "gradient" | "solid" | "animated") => {
    setSelectedStyle(style);
    setIsTransitioning(true);
    setColorCycleIndex(0);
    
    // Apply default settings based on style
    if (style === "solid") {
      const preset = solidColorsArray[0];
      setSettings(prev => ({
        ...prev,
        solidColor1: preset.background,
        textColor: preset.textColor,
        textUppercase: true,
      }));
    } else if (style === "gradient") {
      const preset = gradientsArray[0];
      setSettings(prev => ({
        ...prev,
        gradientColor1: preset[0],
        gradientColor2: preset[1],
      }));
    } else if (style === "photographic") {
      const occasionImageUrl = getOccasionImage(eventType);
      setOriginalImageUrl(occasionImageUrl);
      setCurrentImageUrl(occasionImageUrl);
      setProcessedImageUrl("");
      setAnimatedVideoUrl("");
      setHasGenerated(true);
      setSettings(prev => ({ 
        ...prev, 
        textColor: "#CCFF00", 
        textUppercase: true 
      }));
      
      // Auto-pick best text color from the occasion image
      pickBestTextColor(occasionImageUrl).then(bestColor => {
        setSettings(prev => ({ ...prev, textColor: bestColor }));
      }).catch(console.error);
    } else if (style === "animated") {
      const preset = ANIMATION_PRESETS[0];
      setSettings(prev => ({
        ...prev,
        animationPresetId: preset.id,
        textColor: preset.defaultPrimaryColor,
        solidColor1: preset.defaultBackgroundColor,
        textUppercase: true,
      }));
    }
  }, [solidColorsArray, gradientsArray, eventType]);

  // Called when card animation completes
  const handleTransitionComplete = useCallback(() => {
    setIsTransitioning(false);
    setShowCustomizeSection(true);
  }, []);

  // Handle occasion selection
  const handleOccasionSelect = useCallback((occasion: string, customTitle?: string) => {
    setSelectedOccasion(occasion);
    
    // Set event type and title based on occasion
    setEventType(occasion);
    if (customTitle) {
      setEventTitle(customTitle);
    } else {
      setEventTitle(EVENT_TITLE_PLACEHOLDERS[occasion] || "Your Title Here");
    }
    
    // Show style section after short delay and scroll to it
    setTimeout(() => {
      setShowStyleSection(true);
      setTimeout(() => {
        document.getElementById('style-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }, 400);
  }, []);

  const generateMutation = useMutation({
    mutationFn: async (data: GenerateImageRequest): Promise<GenerateImageResponse> => {
      const response = await apiRequest("POST", "/api/generate-cover", data);
      return response.json();
    },
    onSuccess: (data) => {
      // Use proxy endpoint to avoid CORS issues
      const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(data.imageUrl)}`;
      setImageLoading(true);
      setCurrentImageUrl(proxyUrl);
      toast({
        title: "Success",
        description: "Cover image generated successfully!",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate image",
        variant: "destructive",
      });
    },
  });

  const animateMutation = useMutation({
    mutationFn: async (data: AnimateCoverRequest): Promise<AnimateCoverResponse> => {
      const response = await apiRequest("POST", "/api/animate-cover", data);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.success && data.videoUrl) {
        setAnimatedVideoUrl(data.videoUrl);
        setSelectedImageType('animated'); // Automatically switch to animated view
        toast({
          title: "Animation complete!",
          description: "Your cover has been brought to life",
        });
      } else {
        toast({
          title: "Animation failed",
          description: data.error || "Failed to animate cover",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to animate cover",
        variant: "destructive",
      });
    },
  });

  // Venue options for randomization
  const venueOptions = [
    "Fort Mason Center",
    "The Fillmore",
    "Bill Graham Civic",
    "Greek Theatre",
    "The Warfield",
    "Independent SF",
    "Great American Music Hall",
    "Bottom of the Hill",
    "The Chapel",
    "August Hall",
    "Rickshaw Stop",
    "Slim's",
    "Bimbo's 365 Club",
    "DNA Lounge",
    "Mezzanine",
  ];

  const generateTitleMutation = useMutation({
    mutationFn: async (data: GenerateTitleRequest): Promise<GenerateTitleResponse> => {
      const response = await apiRequest("POST", "/api/generate-title", data);
      return response.json();
    },
    onSuccess: (data) => {
      setEventTitle(data.title);
      
      // Randomize date (within next 6 months)
      const randomDays = Math.floor(Math.random() * 180) + 1;
      const randomDate = new Date();
      randomDate.setDate(randomDate.getDate() + randomDays);
      setEventDate(randomDate);
      
      // Randomize time (evening hours 17:00-23:00)
      const randomHour = Math.floor(Math.random() * 7) + 17;
      const randomMinute = Math.random() > 0.5 ? "00" : "30";
      setEventTime(`${randomHour.toString().padStart(2, "0")}:${randomMinute}`);
      
      // Randomize venue
      const randomVenue = venueOptions[Math.floor(Math.random() * venueOptions.length)];
      setEventVenue(randomVenue);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate title",
        variant: "destructive",
      });
    },
  });

  const handleImageSelect = (imageType: 'original' | 'processed' | 'animated') => {
    setSelectedImageType(imageType);
    if (imageType === 'original' && originalImageUrl) {
      setCurrentImageUrl(originalImageUrl);
    } else if (imageType === 'processed' && processedImageUrl) {
      setCurrentImageUrl(processedImageUrl);
    } else if (imageType === 'animated') {
      // Keep current image URL for video overlay
      // The video will be displayed by CoverPreview component
    }
  };

  const handlePhotoUpload = useCallback(async (file: File) => {
    if (!isValidImageFile(file)) {
      toast({
        title: "Invalid file",
        description: "Please upload a valid image file (JPEG, PNG, or WebP)",
        variant: "destructive",
      });
      return;
    }

    // Clear any previous animation and processed image
    setAnimatedVideoUrl("");
    setProcessedImageUrl("");
    
    // Store the file for later use (text removal, animation)
    setUploadedFile(file);
    
    // Show original image immediately
    const originalUrl = URL.createObjectURL(file);
    setOriginalImageUrl(originalUrl);
    setCurrentImageUrl(originalUrl);
    setSelectedImageType('original');
    
    // For photographic style, auto-pick text color from image
    if (selectedStyle === "photographic") {
      try {
        const bestColor = await pickBestTextColor(originalUrl);
        setSettings(prev => ({ ...prev, textColor: bestColor }));
      } catch (error) {
        console.error('Error picking text color:', error);
      }
    }
  }, [selectedStyle, toast]);

  const handleRemoveText = async () => {
    if (!uploadedFile) {
      toast({
        title: "No image",
        description: "Please upload an image first",
        variant: "destructive",
      });
      return;
    }

    // Set default prompt and show dialog
    const defaultPrompt = `Analyze this image and create a similar version with the same composition, colors, style, and aesthetic, but completely remove all text, words, letters, and writing. Keep all other elements exactly the same - same objects, people, background, lighting, and visual style. The image should look natural and complete without any text elements.`;
    setTextRemovalPrompt(defaultPrompt);
    setShowTextRemovalDialog(true);
  };

  const executeTextRemoval = async () => {
    if (!uploadedFile) return;

    setShowTextRemovalDialog(false);
    setIsProcessingUpload(true);
    setProcessingStatus("Analyzing image for text...");

    try {
      // Resize image if too large
      const resizedFile = await resizeImageIfNeeded(uploadedFile, 5);
      const imageUrl = await fileToDataURL(resizedFile);
      
      // Call API with custom prompt
      const response = await fetch('/api/remove-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl,
          customPrompt: textRemovalPrompt
        }),
      });

      const result = await response.json();
      
      if (result.success && result.textRemoved) {
        setProcessingStatus("Text removed successfully!");
        toast({
          title: "Text removed",
          description: result.analysis || "AI has removed embedded text from your image",
        });
        setProcessedImageUrl(result.processedImageUrl);
        setCurrentImageUrl(result.processedImageUrl);
        setSelectedImageType('processed');
      } else if (result.success && !result.textRemoved) {
        setProcessingStatus("No text found");
        toast({
          title: "No text detected",
          description: "Your image looks good to go!",
        });
        setProcessedImageUrl(result.processedImageUrl);
      } else {
        toast({
          title: "Processing failed",
          description: "Could not analyze image",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error processing image:', error);
      toast({
        title: "Error",
        description: "Failed to process image",
        variant: "destructive",
      });
    } finally {
      setIsProcessingUpload(false);
      setProcessingStatus("");
    }
  };

  const handleMainButton = () => {
    // Contextual button behavior based on selectedStyle
    if (selectedStyle === "photographic") {
      // Photo style: Upload image
      fileInputRef.current?.click();
    } else if (selectedStyle === "gradient") {
      // Gradient style: Cycle through gradient colors
      setAnimatedVideoUrl("");
      const currentGradient = gradientsArray[colorCycleIndex % gradientsArray.length];
      const updatedSettings = {
        ...settings,
        gradientColor1: currentGradient[0],
        gradientColor2: currentGradient[1],
      };
      setSettings(updatedSettings);
      setColorCycleIndex(prev => prev + 1);
    } else if (selectedStyle === "solid") {
      // Solid style: Cycle through solid color presets
      setAnimatedVideoUrl("");
      const currentPreset = solidColorsArray[colorCycleIndex % solidColorsArray.length];
      const updatedSettings = {
        ...settings,
        solidColor1: currentPreset.background,
        textColor: currentPreset.textColor,
        textUppercase: true,
      };
      setSettings(updatedSettings);
      setColorCycleIndex(prev => prev + 1);
    }
  };

  const executeAIGenerate = () => {
    setShowAIGenerateDialog(false);
    setAnimatedVideoUrl("");
    
    const requestData: GenerateImageRequest = {
      title: eventTitle,
      style: "photographic",
      eventType: eventType,
      settings: undefined,
    };
    
    generateMutation.mutate(requestData, {
      onSuccess: () => {
        setHasGenerated(true);
      }
    });
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handlePhotoUpload(file);
    }
  };

  const handleExport = async (platform: 'download' | 'instagram-story' | 'instagram-post') => {
    setIsExporting(true);
    try {
      let targetRatio: '1:1' | '9:16' = settings.aspectRatio;
      if (platform === 'instagram-story') targetRatio = '9:16';
      if (platform === 'instagram-post') targetRatio = '1:1';

      if (!hiddenRendererRef.current) {
         throw new Error("Renderer not initialized");
      }

      const { coverBlob, messageBlob } = await hiddenRendererRef.current.generateImages(targetRatio);
      
      const files = [
          new File([coverBlob], "cover.png", { type: "image/png" }),
          new File([messageBlob], "message.png", { type: "image/png" })
      ];

      if (platform !== 'download' && navigator.share && navigator.canShare && navigator.canShare({ files })) {
          await navigator.share({
              files,
              title: eventTitle || 'My Event',
              text: 'Join us!'
          });
      } else {
          // Download
          const link = document.createElement('a');
          link.href = URL.createObjectURL(files[0]);
          link.download = `cover-${(eventTitle || 'event').replace(/\s+/g, '-').toLowerCase()}.png`;
          link.click();
          
          setTimeout(() => {
              link.href = URL.createObjectURL(files[1]);
              link.download = `message-${(eventTitle || 'event').replace(/\s+/g, '-').toLowerCase()}.png`;
              link.click();
          }, 500);
      }
    } catch (err) {
      console.error("Export failed", err);
      toast({ title: "Export failed", description: "Please try again", variant: "destructive" });
    } finally {
      setIsExporting(false);
      setShowShareDialog(false);
    }
  };

  const handleDownload = () => {
    handleExport('download');
  };

  const handleShare = () => {
    setShowShareDialog(true);
  };

  const handleAnimate = async () => {
    if (!currentImageUrl) {
      toast({
        title: "No image to animate",
        description: "Please generate or upload a cover first",
        variant: "destructive",
      });
      return;
    }

    // Show loading state
    setIsProcessingUpload(true);
    setProcessingStatus("Analyzing image with AI...");

    try {
      // Get the actual image URL (not the proxy URL)
      let imageToAnalyze = currentImageUrl;
      
      // If it's a proxied URL, extract the original
      if (currentImageUrl.includes('/api/proxy-image?url=')) {
        const urlParam = new URL(currentImageUrl, window.location.origin).searchParams.get('url');
        if (urlParam) {
          imageToAnalyze = urlParam;
        }
      }

      // If it's a blob URL, convert the uploaded file to base64
      if (imageToAnalyze.startsWith('blob:') && uploadedFile) {
        imageToAnalyze = await fileToDataURL(uploadedFile);
      }

      // Call GPT-4 Vision analysis endpoint
      const response = await fetch('/api/analyze-animation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: imageToAnalyze,
          eventType: eventType,
          title: eventTitle,
        }),
      });

      const result = await response.json();

      if (result.success && result.animationInstructions) {
        // Set the AI-generated animation instructions
        setAnimationPrompt(result.animationInstructions);
        setShowAnimationDialog(true);
        toast({
          title: "Analysis complete",
          description: "Review and edit the animation instructions below",
        });
      } else {
        throw new Error(result.error || "Failed to analyze image");
      }
    } catch (error) {
      console.error('Error analyzing image:', error);
      toast({
        title: "Analysis failed",
        description: error instanceof Error ? error.message : "Could not analyze image for animation",
        variant: "destructive",
      });
    } finally {
      setIsProcessingUpload(false);
      setProcessingStatus("");
    }
  };

  const executeAnimation = async () => {
    if (!currentImageUrl) return;

    setShowAnimationDialog(false);
    
    // Clear previous animation immediately to prevent flash of stale video
    setAnimatedVideoUrl("");

    // Get the actual image URL (not the proxy URL)
    let imageToAnimate = currentImageUrl;
    
    // If it's a proxied URL, extract the original
    if (currentImageUrl.includes('/api/proxy-image?url=')) {
      const urlParam = new URL(currentImageUrl, window.location.origin).searchParams.get('url');
      if (urlParam) {
        imageToAnimate = urlParam;
      }
    }

    // If it's a blob URL, convert the uploaded file to base64
    if (imageToAnimate.startsWith('blob:') && uploadedFile) {
      try {
        imageToAnimate = await fileToDataURL(uploadedFile);
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to process uploaded image",
          variant: "destructive",
        });
        return;
      }
    }

    animateMutation.mutate({
      imageUrl: imageToAnimate,
      eventType: eventType,
      title: eventTitle,
      customPrompt: animationPrompt,
    } as any);
  };

  const togglePanel = (panel: PanelType) => {
    setActivePanel(activePanel === panel ? null : panel);
  };

  const handleRandomizeColors = () => {
    if (selectedStyle === "solid") {
      const nextIndex = (colorCycleIndex + 1) % solidColorsArray.length;
      const preset = solidColorsArray[nextIndex];
      setSettings(prev => ({
        ...prev,
        solidColor1: preset.background,
        textColor: preset.textColor,
      }));
      setColorCycleIndex(nextIndex);
    } else if (selectedStyle === "gradient") {
      const nextIndex = (colorCycleIndex + 1) % gradientsArray.length;
      const gradient = gradientsArray[nextIndex];
      setSettings(prev => ({
        ...prev,
        gradientColor1: gradient[0],
        gradientColor2: gradient[1],
      }));
      setColorCycleIndex(nextIndex);
    }
  };


  const LayoutPanel = () => (
    <FloatingPanel title="Layout" isOpen={activePanel === 'layout'} onClose={() => setActivePanel(null)} theme={settings.theme}>
      <div className="grid grid-cols-3 gap-2">
        {layoutTemplatesList.map((layout) => {
          const isSelected = selectedLayout === layout.id;
          return (
            <button
              key={layout.id}
              onClick={() => {
                setSelectedLayout(layout.id as LayoutTemplateId);
                setActivePanel(null);
              }}
              className={`relative aspect-square rounded-lg border-2 transition-all overflow-hidden ${
                isSelected 
                  ? (settings.theme === 'light' 
                      ? "border-black ring-2 ring-black ring-offset-2 ring-offset-white" 
                      : "border-white ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a]")
                  : (settings.theme === 'light' ? "border-[#ddd] hover:border-[#999]" : "border-[#333] hover:border-[#555]")
              }`}
              style={{ backgroundColor: settings.theme === 'light' ? '#e5e5e5' : '#2a2a2a' }}
              title={layout.name}
              data-testid={`layout-${layout.id}`}
            >
              <div className="absolute inset-0 p-1.5">
                <div 
                  className="absolute bg-white/80 rounded-sm"
                  style={{
                    width: layout.title.textAlign === 'center' ? '60%' : '50%',
                    height: '12%',
                    top: layout.title.top && layout.title.top !== 'auto' ? layout.title.top : undefined,
                    bottom: layout.title.bottom && layout.title.bottom !== 'auto' ? layout.title.bottom : undefined,
                    left: layout.title.textAlign === 'center' ? '50%' : (layout.title.left || undefined),
                    right: layout.title.textAlign === 'right' ? (layout.title.right || undefined) : undefined,
                    transform: layout.title.textAlign === 'center' ? 'translateX(-50%)' : undefined,
                  }}
                />
                <div 
                  className="absolute bg-white/50 rounded-sm"
                  style={{
                    width: '30%',
                    height: '6%',
                    top: layout.dateTime.top && layout.dateTime.top !== 'auto' 
                      ? `calc(${layout.title.top || '7%'} + 16%)` 
                      : undefined,
                    bottom: layout.dateTime.bottom && layout.dateTime.bottom !== 'auto' ? layout.dateTime.bottom : undefined,
                    left: layout.dateTime.textAlign === 'center' ? '50%' : (layout.dateTime.left || undefined),
                    right: layout.dateTime.textAlign === 'right' ? (layout.dateTime.right || undefined) : undefined,
                    transform: layout.dateTime.textAlign === 'center' ? 'translateX(-50%)' : undefined,
                  }}
                />
                <div 
                  className="absolute bg-white/50 rounded-sm"
                  style={{
                    width: '35%',
                    height: '6%',
                    bottom: layout.venue.bottom || '7%',
                    left: layout.venue.textAlign === 'center' ? '50%' : (layout.venue.left || undefined),
                    right: layout.venue.textAlign === 'right' ? (layout.venue.right || undefined) : undefined,
                    transform: layout.venue.textAlign === 'center' ? 'translateX(-50%)' : undefined,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </FloatingPanel>
  );


  const LogoPanel = () => (
    <FloatingPanel title="Logo" isOpen={activePanel === 'logo'} onClose={() => setActivePanel(null)} theme={settings.theme}>
      <div className="space-y-3">
        <input
          ref={logoInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && isValidImageFile(file)) {
              const url = URL.createObjectURL(file);
              setLogoUrl(url);
            }
          }}
          className="hidden"
        />
        <Button
          variant="outline"
          onClick={() => logoInputRef.current?.click()}
          className={`w-full h-[44px] border rounded-lg founders-grotesk ${
            settings.theme === 'light' 
              ? "border-[#ddd] text-[#666] bg-white hover:bg-[#f0f0f0] hover:text-black" 
              : "border-[#333] text-[#888] bg-[#2a2a2a] hover:bg-[#333] hover:text-white"
          }`}
          data-testid="button-upload-logo"
        >
          <Upload className="w-4 h-4 mr-2" />
          {logoUrl ? "Change Logo" : "Upload Logo"}
        </Button>
        {logoUrl && (
          <div className={`flex items-center justify-between p-3 rounded-lg ${settings.theme === 'light' ? 'bg-[#e5e5e5]' : 'bg-[#2a2a2a]'}`}>
            <img src={logoUrl} alt="Logo preview" className="h-10 w-10 object-contain rounded" />
            <button
              onClick={() => setLogoUrl("")}
              className={`text-sm founders-grotesk ${settings.theme === 'light' ? 'text-[#666] hover:text-black' : 'text-[#888] hover:text-white'}`}
            >
              Remove
            </button>
          </div>
        )}
      </div>
    </FloatingPanel>
  );

  const FontPanel = () => {
    const selectedFont = fontCatalog.find(f => f.id === settings.fontId);
    return (
      <FloatingPanel title="Font" isOpen={activePanel === 'font'} onClose={() => setActivePanel(null)} theme={settings.theme}>
        <div className="grid grid-cols-2 gap-2">
          {fontCatalog.map((font) => {
            const isSelected = settings.fontId === font.id;
            return (
              <button
                key={font.id}
                onClick={() => {
                  loadFont(font.id);
                  setSettings(prev => ({ ...prev, fontId: font.id }));
                  setActivePanel(null);
                }}
                className={`relative flex items-center justify-between p-3 rounded-lg border-2 transition-all text-left ${
                  isSelected
                    ? (settings.theme === 'light' ? "border-black bg-black/10" : "border-white bg-white/10")
                    : (settings.theme === 'light' ? "border-[#ddd] hover:border-[#999] bg-white" : "border-[#333] hover:border-[#555] bg-[#2a2a2a]")
                }`}
                data-testid={`font-option-${font.id}`}
              >
                <span
                  className={`text-base truncate pr-2 ${settings.theme === 'light' ? 'text-black' : 'text-white'}`}
                  style={{ fontFamily: getFontFamily(font.id) }}
                >
                  {font.name}
                </span>
                {isSelected && (
                  <Check className={`w-4 h-4 flex-shrink-0 ${settings.theme === 'light' ? 'text-black' : 'text-white'}`} />
                )}
              </button>
            );
          })}
        </div>
      </FloatingPanel>
    );
  };

  return (
    <div className="min-h-screen text-[18px] transition-colors duration-300 bg-[#f5f5f5] pb-[64px]">
      {/* Hero Landing Section */}
      <HeroLanding
        onSaveClick={handleDownload}
        onShareClick={handleShare}
        onScrolledPast={setHasScrolledPastHero}
        showActionButtons={false}
        eventType={eventType}
        showEventType={showStyleSection || showCustomizeSection}
        theme={settings.theme}
        coverInfoStyle={settings.coverInfoStyle}
        onThemeChange={(theme) => setSettings(prev => ({ ...prev, theme }))}
        onCoverInfoStyleChange={(coverInfoStyle) => setSettings(prev => ({ ...prev, coverInfoStyle }))}
        onMixedFontsChange={(useMixedFonts) => setSettings(prev => ({ ...prev, useMixedFonts }))}
        hideHeroContent={showCustomizeSection}
        useMixedFonts={settings.useMixedFonts}
        aspectRatio={settings.aspectRatio}
        onAspectRatioChange={(aspectRatio) => setSettings(prev => ({ ...prev, aspectRatio }))}
        onEventTypeClick={() => {
          setShowCustomizeSection(false);
          setSelectedStyle(null);
          setSelectedOccasion(null);
          setShowStyleSection(false);
          setTimeout(() => {
            document.getElementById('occasion-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 100);
        }}
        onLogoClick={() => {
          // Reset all flow state
          setSelectedOccasion(null);
          setShowStyleSection(false);
          setSelectedStyle(null);
          setShowCustomizeSection(false);
          
          // Close any open panels/dialogs
          setActivePanel(null);
          setShowSettings(false);
          setShowTextRemovalDialog(false);
          setShowAnimationDialog(false);
          setShowAIGenerateDialog(false);
          setShowMessagePage(false);
          setIsFlipped(false);
          
          // Reset image-related state
          setCurrentImageUrl("");
          setOriginalImageUrl("");
          setProcessedImageUrl("");
          setAnimatedVideoUrl("");
          setUploadedFile(null);
          setSelectedImageType('original');
          setIsProcessingUpload(false);
          setProcessingStatus("");
          setImageLoading(false);
          setHasGenerated(false);
          
          // Reset customization state
          setLogoUrl("");
          setColorCycleIndex(0);
          setIsHoveringInfoPill(false);
          setAdditionalInfo("");
          
          // Scroll to top after state updates
          setTimeout(() => {
            // Try scrollIntoView first (works better with scroll snapping)
            const heroSection = document.getElementById('hero-section') || document.querySelector('section');
            if (heroSection) {
              heroSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              // Fallback to window scroll
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }, 50);
        }}
      />
      {/* Occasion Selection Section - Hide after style is selected */}
      <AnimatePresence>
        {!showCustomizeSection && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <OccasionSection
              selectedOccasion={selectedOccasion}
              onOccasionSelect={handleOccasionSelect}
              theme={settings.theme}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {/* Shared layout context for smooth transitions */}
      <LayoutGroup>
        {/* Artwork Style Selection Section - Show after occasion selected, hide after style transition */}
        <AnimatePresence>
          {showStyleSection && !showCustomizeSection && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <ArtworkStyleSection
                selectedStyle={selectedStyle}
                onStyleSelect={handleStyleSelect}
                isTransitioning={isTransitioning}
                onTransitionComplete={handleTransitionComplete}
                eventTitle={eventTitle}
                eventType={eventType}
                theme={settings.theme}
                aspectRatio={settings.aspectRatio}
                onAspectRatioChange={(aspectRatio) => setSettings(prev => ({ ...prev, aspectRatio }))}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Customize Section - Unified Centered Layout */}
        <AnimatePresence>
          {showCustomizeSection && (
            <motion.div 
              id="customize-section" 
              className={`snap-start scroll-mt-16 relative h-[100dvh] overflow-hidden md:overflow-visible transition-colors duration-300 flex flex-col ${settings.theme === 'light' ? 'bg-[#f5f5f5]' : 'bg-black'}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {/* Centered content area - scrollable inner wrapper */}
              <div className="flex-1 h-full flex flex-col items-center justify-center py-28 md:py-0 px-4 overflow-y-auto scrollbar-hide">
                <div className="w-full max-w-lg flex flex-col items-center gap-5">
                {/* Preview Area */}
                <motion.div 
                  className="w-full overflow-visible" 
                  layoutId={settings.coverInfoStyle === 'flip' ? "cover-preview" : undefined}
                  layout={settings.coverInfoStyle === 'flip'}
                  transition={{ duration: 1.24, ease: [0.32, 0.72, 0, 1] }}
                >
                  {settings.coverInfoStyle === 'flip' ? (
                    <FlippableCover
                      imageUrl={currentImageUrl}
                      title={eventTitle}
                      isGenerating={generateMutation.isPending || imageLoading || isProcessingUpload || animateMutation.isPending}
                      selectedStyle={selectedStyle}
                      settings={settings}
                      videoUrl={animatedVideoUrl}
                      showVideo={selectedImageType === 'animated' && !!animatedVideoUrl}
                      onImageLoaded={() => setImageLoading(false)}
                      onTitleChange={setEventTitle}
                      fontSize={fontSize}
                      logoUrl={logoUrl}
                      eventDate={formatDate(eventDate, dateFormat)}
                      eventTime={formatTime(eventTime)}
                      eventVenue={eventVenue}
                      eventType={eventType}
                      messageTone={messageTone}
                      onMessageToneChange={setMessageTone}
                      onDateChange={(newDate) => {}}
                      onTimeChange={(newTime) => {
                        const match = newTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
                        if (match) {
                          let hours = parseInt(match[1]);
                          const minutes = match[2];
                          const period = match[3].toUpperCase();
                          if (period === "PM" && hours !== 12) hours += 12;
                          if (period === "AM" && hours === 12) hours = 0;
                          setEventTime(`${hours.toString().padStart(2, "0")}:${minutes}`);
                        }
                      }}
                      onVenueChange={setEventVenue}
                      layout={layoutTemplates[selectedLayout]}
                      isFlipped={isFlipped}
                      aspectRatio={settings.aspectRatio}
                      additionalInfo={additionalInfo}
                      onAdditionalInfoChange={setAdditionalInfo}
                      hoverRotation={isHoveringInfoPill && !isFlipped ? 8 : 0}
                    />
                  ) : (
                    <div className="relative w-[90%] md:w-full mx-auto" style={{ marginLeft: isMobile ? 'auto' : 'calc(50% - 45% - 4%)', marginRight: isMobile ? 'auto' : undefined }}>
                      {/* Sliding container for cover + message page */}
                      <div className={`grid md:flex items-start justify-center md:gap-4`}>
                        {/* Cover Preview - slides left when message page shows */}
                        <motion.div 
                          className={`flex-shrink-0 relative z-10 w-auto md:w-full md:col-auto col-start-1 row-start-1 ${settings.aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'}`}
                          style={{
                            maxHeight: isMobile ? 'calc(100dvh - 280px)' : undefined,
                            width: isMobile ? '100%' : '100%',
                            marginLeft: 'auto',
                            marginRight: 'auto',
                          }}
                          animate={{ 
                            x: showMessagePage ? (isMobile ? '-120%' : '-52%') : '0%'
                          }}
                          transition={{ 
                            type: "spring", 
                            stiffness: 200, 
                            damping: 25
                          }}
                        >
                          <CoverPreview
                            imageUrl={currentImageUrl}
                            title={eventTitle}
                            isGenerating={generateMutation.isPending || imageLoading || isProcessingUpload || animateMutation.isPending}
                            selectedStyle={selectedStyle}
                            settings={settings}
                            videoUrl={animatedVideoUrl}
                            showVideo={selectedImageType === 'animated' && !!animatedVideoUrl}
                            onImageLoaded={() => setImageLoading(false)}
                            onTitleChange={setEventTitle}
                            fontSize={fontSize}
                            logoUrl={logoUrl}
                            eventDate={formatDate(eventDate, dateFormat)}
                            eventTime={formatTime(eventTime)}
                            eventVenue={eventVenue}
                            layout={layoutTemplates[selectedLayout]}
                            aspectRatio={settings.aspectRatio}
                          />
                        </motion.div>
                        {/* Message Page - slides out from under the cover */}
                        <motion.div 
                          className={`flex-shrink-0 relative z-0 w-auto md:w-full md:col-auto col-start-1 row-start-1 ${settings.aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'}`}
                          style={{ 
                            marginLeft: isMobile ? 0 : '-100%',
                            maxHeight: isMobile ? 'calc(100dvh - 280px)' : undefined,
                            width: isMobile ? '100%' : '100%',
                          }}
                          initial={false}
                          animate={{ 
                            x: showMessagePage ? (isMobile ? '0%' : '52%') : (isMobile ? '120%' : (isHoveringInfoPill && !showMessagePage ? '8%' : '0%')),
                          }}
                          transition={{ 
                            type: "spring", 
                            stiffness: 200, 
                            damping: 25
                          }}
                          onClick={() => !showMessagePage && setShowMessagePage(true)}
                        >
                          <MessagePage
                            additionalInfo={additionalInfo}
                            settings={settings}
                            selectedStyle={selectedStyle}
                            onAdditionalInfoChange={setAdditionalInfo}
                            eventType={eventType}
                            messageTone={messageTone}
                            onMessageToneChange={setMessageTone}
                          />
                        </motion.div>
                      </div>
                      <div className="flex justify-center mt-6 mb-4">
                        <div className={`flex p-1 rounded-full ${settings.theme === 'light' ? 'bg-black/5' : 'bg-white/10'}`}>
                          <button
                            onClick={() => setShowMessagePage(false)}
                            className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                              !showMessagePage
                                ? (settings.theme === 'light' ? 'bg-white text-black shadow-sm' : 'bg-[#333] text-white shadow-sm')
                                : (settings.theme === 'light' ? 'text-gray-500 hover:text-black' : 'text-gray-400 hover:text-white')
                            }`}
                          >
                            Cover
                          </button>
                          <button
                            onClick={() => setShowMessagePage(true)}
                            className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                              showMessagePage
                                ? (settings.theme === 'light' ? 'bg-white text-black shadow-sm' : 'bg-[#333] text-white shadow-sm')
                                : (settings.theme === 'light' ? 'text-gray-500 hover:text-black' : 'text-gray-400 hover:text-white')
                            }`}
                          >
                            Message
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
            
            {/* Image Thumbnails */}
            {(processedImageUrl || animatedVideoUrl) && (
              <ImageThumbnails
                originalImage={originalImageUrl}
                processedImage={processedImageUrl}
                animatedVideo={animatedVideoUrl}
                isProcessing={isProcessingUpload}
                isAnimating={animateMutation.isPending}
                selectedImage={selectedImageType}
                onImageSelect={handleImageSelect}
              />
            )}
            
            {/* Processing status */}
            {isProcessingUpload && (
              <div className="text-center text-sm text-[#888] founders-grotesk mt-2">
                {processingStatus}
              </div>
            )}
          </motion.div>

          {/* Pill Toggle Buttons - Staggered fade up */}
          {/* Pills hidden; replaced by bottom bar interaction */}

                </div>
              </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInputChange}
            className="hidden"
          />

          {/* Floating Panels - Bottom bar on desktop; drawer on mobile handled in FloatingPanel */}
          <div
            className="absolute inset-x-0 bottom-0 w-full px-4 pb-6 md:px-0 md:pb-0 z-30 flex justify-center transition-all duration-200"
            style={{ 
              bottom: keyboardOffset,
              paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom) + 10px)'
            }}
          >
            <div className="flex h-[48px] md:h-[60px] px-2 relative items-center justify-center w-full max-w-[960px] mx-auto">
              {/* Base pills row (separate pills) with flip-out */}
              <AnimatePresence initial={false}>
                {!activePanel && (
                  <motion.div
                    key="pill-row"
                    layoutId="pill-bar"
                    initial={{ opacity: 1, y: 0 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                    className="flex items-center justify-center gap-3 w-full"
                    style={{ transformOrigin: "50% 50%" }}
                  >
                    {(showMessagePage 
                      ? [
                          { id: 'tone', icon: Sparkles, label: 'Tone', onClick: () => togglePanel('tone'), isActive: activePanel === 'tone' },
                          { id: 'layout', icon: LayoutGrid, label: 'Layout', onClick: () => togglePanel('layout'), isActive: activePanel === 'layout' },
                          { id: 'style', icon: Palette, label: 'Style', onClick: () => togglePanel('style'), isActive: activePanel === 'style' },
                          { id: 'font', icon: Type, label: 'Font', onClick: () => togglePanel('font'), isActive: activePanel === 'font' },
                        ]
                      : [
                          { id: 'layout', icon: LayoutGrid, label: 'Layout', onClick: () => togglePanel('layout'), isActive: activePanel === 'layout' },
                          { id: 'style', icon: Palette, label: 'Style', onClick: () => togglePanel('style'), isActive: activePanel === 'style' },
                          { id: 'font', icon: Type, label: 'Font', onClick: () => togglePanel('font'), isActive: activePanel === 'font' },
                          { id: 'logo', icon: ImageIcon, label: 'Logo', onClick: () => togglePanel('logo'), isActive: activePanel === 'logo' },
                        ]
                    ).map((pill) => (
                      <button
                        key={pill.id}
                        onClick={pill.onClick}
                    className={`flex items-center gap-1.5 md:gap-2 px-3 md:px-5 h-[48px] md:h-[60px] rounded-full text-sm md:text-base font-medium founders-grotesk transition-colors border backdrop-blur-[24px] shadow-lg ${
                      pill.isActive
                        ? (settings.theme === 'light'
                            ? "bg-black text-white border-black shadow-black/10"
                            : "bg-white text-black border-white shadow-black/10")
                        : (settings.theme === 'light'
                            ? "bg-white/80 text-black/80 border-black/10 shadow-black/5 hover:bg-black/5"
                            : "bg-[#1a1a1a]/80 text-white/90 border-white/10 shadow-black/20 hover:bg-white/5")
                    }`}
                        data-testid={`pill-${pill.id}`}
                      >
                        <pill.icon className="w-4 h-4 md:w-5 md:h-5" />
                        {pill.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Active bar overlay (morph) with flip-in */}
              <AnimatePresence initial={false}>
                {activePanel && (
                  <motion.div
                    key="active-bar"
                    layoutId="pill-bar"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ transformOrigin: "50% 50%" }}
                  >
                    <div className="flex items-center h-[48px] md:h-[60px] rounded-full bg-white/95 dark:bg-[#111]/95 border border-[#e5e5e5] dark:border-[#2a2a2a] shadow-lg backdrop-blur-sm px-2 md:px-3 gap-2 w-auto max-w-[95vw] md:max-w-[60vw]">
                      <button
                        onClick={() => setActivePanel(null)}
                        className="flex items-center justify-center h-8 w-8 md:h-10 md:w-10 rounded-full border text-sm font-medium transition-all bg-black text-white border-black hover:opacity-90 shrink-0"
                        aria-label="Close"
                        data-testid="button-close-active-panel"
                      >
                        <X className="w-3.5 h-3.5 md:w-4 md:h-4" />
                      </button>

                      <div className="flex-1 min-w-0 flex items-center gap-2 md:gap-3 h-[38px] md:h-[46px] px-1 md:px-2 overflow-x-auto scrollbar-hide snap-x snap-mandatory" style={{ scrollPadding: '12px', maskImage: 'linear-gradient(to right, transparent, black 24px, black calc(100% - 24px), transparent)', WebkitMaskImage: 'linear-gradient(to right, transparent, black 24px, black calc(100% - 24px), transparent)' }}>
                        {activePanel === 'tone' && (
                          <>
                            {MESSAGE_TONES.map((t) => (
                              <button
                                key={t.id}
                                onClick={() => {
                                  setMessageTone(t.id);
                                  if (eventType) {
                                    setAdditionalInfo(getMessageTemplate(eventType, t.id));
                                  }
                                }}
                                className={`snap-start flex items-center gap-1.5 md:gap-2 px-2 md:px-3 h-8 md:h-10 rounded-full border text-xs md:text-sm font-medium transition-all whitespace-nowrap ${
                                  messageTone === t.id
                                    ? "border-black bg-black text-white"
                                    : "border-transparent bg-white/80 text-black/80 hover:bg-black/5"
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </>
                        )}

                        {activePanel === 'layout' && (
                          showMessagePage ? (
                            <>
                              {[
                                { id: 'left', icon: AlignLeft, label: 'Left' },
                                { id: 'center', icon: AlignCenter, label: 'Center' },
                                { id: 'right', icon: AlignRight, label: 'Right' },
                              ].map((align) => (
                                <button
                                  key={align.id}
                                  onClick={() => setSettings(prev => ({ ...prev, messageAlign: align.id as 'left' | 'center' | 'right' }))}
                                  className={`snap-start flex items-center gap-1.5 md:gap-2 px-2 md:px-3 h-8 md:h-10 rounded-full border text-xs md:text-sm font-medium transition-all whitespace-nowrap ${
                                    (settings.messageAlign || 'center') === align.id
                                      ? "border-black bg-black text-white"
                                      : "border-transparent bg-white/80 text-black/80 hover:bg-black/5"
                                  }`}
                                  title={`Align ${align.label}`}
                                >
                                  <align.icon className="w-4 h-4" />
                                  <span className="hidden md:inline">{align.label}</span>
                                </button>
                              ))}
                            </>
                          ) : (
                            <>
                              {layoutTemplatesList.map((layout) => {
                                const isSelected = selectedLayout === layout.id;
                                const Icon = LAYOUT_ICONS[layout.id] || LayoutGrid;
                                return (
                                  <button
                                    key={layout.id}
                                    onClick={() => {
                                      setSelectedLayout(layout.id as LayoutTemplateId);
                                    }}
                                    className={`snap-start flex items-center justify-center gap-1.5 md:gap-2 px-2 md:px-3 h-8 md:h-10 min-w-[32px] md:min-w-[40px] rounded-full border text-xs md:text-sm font-medium transition-all ${
                                      isSelected
                                        ? "border-black bg-black text-white"
                                        : "border-transparent bg-white/80 text-black/80 hover:bg-black/5"
                                    }`}
                                    title={layout.name || formatLabel(layout.id)}
                                    data-testid={`layout-${layout.id}`}
                                  >
                                    <Icon className="w-4 h-4 md:w-5 md:h-5" />
                                    <span className="hidden md:inline whitespace-nowrap">{layout.name || formatLabel(layout.id)}</span>
                                  </button>
                                );
                              })}
                            </>
                          )
                        )}

                        {activePanel === 'style' && (
                          showMessagePage ? (
                            <>
                              {([
                                { id: 'theme', label: 'Std' },
                                { id: 'cover', label: 'Match' },
                                { id: 'contrast', label: 'Contrast' },
                              ] as const).map((mode) => (
                                <button
                                  key={mode.id}
                                  onClick={() => setSettings(prev => ({ ...prev, messageColorMode: mode.id }))}
                                  className={`snap-start flex items-center justify-center h-8 md:h-10 px-3 rounded-full border transition-all shrink-0 text-xs md:text-sm font-medium ${
                                    (settings.messageColorMode || 'theme') === mode.id
                                      ? "bg-black text-white border-black"
                                      : "bg-white/80 text-black/80 border-transparent hover:bg-black/5"
                                  }`}
                                >
                                  {mode.label}
                                </button>
                              ))}
                            </>
                          ) : selectedStyle === 'gradient' ? (
                            <>
                              {Object.entries(gradientPresets).map(([key, preset]) => {
                                const isSelected = settings.gradientColor1 === preset.stops[0] && settings.gradientColor2 === preset.stops[1];
                                return (
                                  <button
                                    key={key}
                                    onClick={() => {
                                      setSettings(prev => ({ ...prev, gradientColor1: preset.stops[0], gradientColor2: preset.stops[1] }));
                                      setColorCycleIndex(0);
                                    }}
                                    className={`snap-start flex items-center justify-center w-8 h-8 md:w-10 md:h-10 aspect-square p-0 rounded-full border transition-all shrink-0 overflow-hidden ${
                                      isSelected
                                        ? "border-black ring-2 ring-black ring-offset-2"
                                        : "border-transparent hover:opacity-80"
                                    }`}
                                    data-testid={`gradient-preset-${key}`}
                                    aria-label={key}
                                    style={{ background: gradientToCSS(preset) }}
                                  />
                                );
                              })}
                            </>
                          ) : (
                            <>
                              {selectedStyle === 'animated' ? (
                                ANIMATION_PRESETS.map((preset) => {
                                  const isSelected = settings.animationPresetId === preset.id;
                                  return (
                                    <button
                                      key={preset.id}
                                      onClick={() => {
                                        setSettings(prev => ({
                                          ...prev,
                                          animationPresetId: preset.id,
                                          textColor: preset.defaultPrimaryColor,
                                          solidColor1: preset.defaultBackgroundColor,
                                          textUppercase: true
                                        }));
                                      }}
                                      className={`snap-start flex items-center justify-center h-8 md:h-10 px-3 md:px-4 rounded-full border transition-all shrink-0 whitespace-nowrap text-xs md:text-sm font-medium ${
                                        isSelected
                                          ? "border-black bg-black text-white"
                                          : "border-transparent bg-white/80 text-black/80 hover:bg-black/5"
                                      }`}
                                    >
                                      {preset.name}
                                    </button>
                                  );
                                })
                              ) : (
                                Object.entries(solidColorPresets).map(([key, preset]) => {
                                  const isSelected = settings.solidColor1 === preset.background && settings.textColor === preset.textColor;
                                  return (
                                    <button
                                      key={key}
                                      onClick={() => {
                                        setSettings(prev => ({ ...prev, solidColor1: preset.background, textColor: preset.textColor, textUppercase: true }));
                                        setColorCycleIndex(0);
                                      }}
                                      className={`snap-start flex items-center justify-center w-8 h-8 md:w-10 md:h-10 aspect-square p-0 rounded-full border transition-all shrink-0 overflow-hidden ${
                                        isSelected
                                          ? "border-black ring-2 ring-black ring-offset-2"
                                          : "border-transparent hover:opacity-80"
                                      }`}
                                      data-testid={`solid-preset-${key}`}
                                      aria-label={key}
                                      style={{ backgroundColor: preset.background }}
                                    >
                                      <span
                                        className="text-xs md:text-sm font-bold leading-none"
                                        style={{ color: preset.textColor }}
                                      >
                                        A
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </>
                          )
                        )}

                        {activePanel === 'font' && (
                          <>
                            {fontCatalog.map((font) => {
                              const isSelected = settings.fontId === font.id;
                              return (
                                <button
                                  key={font.id}
                                  onClick={() => {
                                    loadFont(font.id);
                                    setSettings(prev => ({ ...prev, fontId: font.id }));
                                  }}
                                  className={`snap-start flex items-center gap-1.5 md:gap-2 px-2 md:px-3 h-8 md:h-10 rounded-full border text-xs md:text-sm font-medium transition-all ${
                                    isSelected
                                      ? "border-black bg-black text-white"
                                      : "border-transparent bg-white/80 text-black/80 hover:bg-black/5"
                                  }`}
                                  style={{ fontFamily: getFontFamily(font.id) }}
                                  data-testid={`font-option-${font.id}`}
                                >
                                  <span className="whitespace-nowrap">{font.name || formatLabel(font.id)}</span>
                                </button>
                              );
                            })}
                          </>
                        )}

                        {activePanel === 'logo' && (
                          <>
                            <button
                              onClick={() => logoInputRef.current?.click()}
                              className="snap-start flex items-center gap-1.5 md:gap-2 px-2 md:px-3 h-8 md:h-10 rounded-full border border-transparent text-xs md:text-sm font-medium transition-all bg-white/80 text-black/80 hover:bg-black/5"
                              data-testid="button-upload-logo-compact"
                            >
                              <Upload className="w-3.5 h-3.5 md:w-4 md:h-4" />
                              {logoUrl ? "Change Logo" : "Upload Logo"}
                            </button>
                            {logoUrl && (
                              <button
                                onClick={() => setLogoUrl("")}
                                className="snap-start flex items-center gap-1.5 md:gap-2 px-2 md:px-3 h-8 md:h-10 rounded-full border border-transparent text-xs md:text-sm font-medium transition-all bg-white/80 text-black/80 hover:bg-black/5"
                              >
                                Remove Logo
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

</div>

          {/* Remove Text Button - Absolute positioned, only rendered when photo is uploaded */}
          {uploadedFile && (
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-10">
              <Button
                onClick={handleRemoveText}
                disabled={isProcessingUpload}
                className="bg-white hover:bg-white/90 text-black p-3 rounded-full shadow-sm min-h-[45px] w-[45px] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="button-remove-text"
                title="Remove text from image"
              >
                <Eraser className="w-4 h-4" />
              </Button>
            </div>
          )}
      </motion.div>
        )}
      </AnimatePresence>
      </LayoutGroup>
      {/* Settings Panel */}
      <SettingsPanel
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onSettingsChange={setSettings}
      />
      {/* Text Removal Prompt Dialog */}
      <Dialog open={showTextRemovalDialog} onOpenChange={setShowTextRemovalDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Text Removal Prompt</DialogTitle>
            <DialogDescription>
              Review and edit the AI prompt that will be used to remove text from your image. The prompt tells the AI how to recreate your image without text.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              value={textRemovalPrompt}
              onChange={(e) => setTextRemovalPrompt(e.target.value)}
              className="min-h-[200px] font-mono text-sm"
              placeholder="Enter your custom prompt..."
            />
            <p className="text-xs text-[#666565] mt-2">
              Tip: Be specific about what should stay the same (colors, composition, style) and what should be removed (text, words, letters).
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowTextRemovalDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={executeTextRemoval}
              className="bg-[#161719] hover:bg-[#161719]/90"
            >
              Remove Text
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Animation Prompt Dialog */}
      <Dialog open={showAnimationDialog} onOpenChange={setShowAnimationDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Animation Prompt</DialogTitle>
            <DialogDescription>
              Review and edit the animation instructions. These tell the AI how to bring your cover to life with subtle motion. Keep it under 1000 characters for best results.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              value={animationPrompt}
              onChange={(e) => setAnimationPrompt(e.target.value)}
              className="min-h-[200px] font-mono text-sm"
              placeholder="Enter your custom animation prompt..."
              maxLength={1000}
            />
            <p className="text-xs text-[#666565] mt-2">
              {animationPrompt.length}/1000 characters • Tip: Use short bullet points describing background animation, lighting effects, camera motion, and elements to keep static.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAnimationDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={executeAnimation}
              className="bg-[#161719] hover:bg-[#161719]/90"
            >
              Animate Cover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* AI Generation Prompt Dialog */}
      <Dialog open={showAIGenerateDialog} onOpenChange={setShowAIGenerateDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit AI Generation Prompt</DialogTitle>
            <DialogDescription>
              Review and edit the AI prompt that will be used to generate your cover image. Describe the visual style, mood, colors, and composition you want.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              value={aiGeneratePrompt}
              onChange={(e) => setAIGeneratePrompt(e.target.value)}
              className="min-h-[200px] font-mono text-sm"
              placeholder="Enter your custom prompt..."
            />
            <p className="text-xs text-[#666565] mt-2">
              Tip: Be specific about visual style, color schemes, composition, and mood. Mention the event type and any specific elements you want included.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAIGenerateDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={executeAIGenerate}
              disabled={generateMutation.isPending}
              className="bg-[#161719] hover:bg-[#161719]/90"
            >
              {generateMutation.isPending ? "Generating..." : "Generate Image"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <HiddenRenderer
        ref={hiddenRendererRef}
        imageUrl={currentImageUrl}
        title={eventTitle}
        selectedStyle={selectedStyle}
        settings={settings}
        logoUrl={logoUrl}
        eventDate={eventDate ? formatDate(eventDate, dateFormat) : ""}
        eventTime={eventTime ? formatTime(eventTime) : ""}
        eventVenue={eventVenue}
        layout={layoutTemplates[selectedLayout]}
        messageText={additionalInfo || getMessageTemplate(eventType, messageTone)}
      />
      <ShareDialog 
        open={showShareDialog} 
        onOpenChange={setShowShareDialog} 
        onShare={handleExport}
        isProcessing={isExporting}
      />
    </div>
  );
}
