import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { Search, Upload, Wand2, Loader2, Shuffle } from "lucide-react";

// Sort photos to rank 1:1 aspect ratio higher
function sortPhotosByAspectRatio(photos: UnsplashPhoto[]): UnsplashPhoto[] {
  return [...photos].sort((a, b) => {
    const ratioA = a.width / a.height;
    const ratioB = b.width / b.height;
    const distanceA = Math.abs(1 - ratioA);
    const distanceB = Math.abs(1 - ratioB);
    return distanceA - distanceB;
  });
}

interface UnsplashPhoto {
  id: string;
  urls: {
    thumb: string;
    small: string;
    regular: string;
    full: string;
  };
  width: number;
  height: number;
  alt: string;
  photographer: {
    name: string;
    username: string;
    link: string;
  };
  downloadLocation: string;
}

interface PhotoSourcePickerProps {
  onPhotoSelect: (imageUrl: string, source: 'upload' | 'unsplash' | 'ai') => void;
  onUploadClick: () => void;
  onAIGenerate: (prompt: string) => void;
  isGenerating?: boolean;
  eventTitle?: string;
  eventType?: string;
}

export function PhotoSourcePicker({
  onPhotoSelect,
  onUploadClick,
  onAIGenerate,
  isGenerating = false,
  eventTitle = "",
  eventType = "event",
}: PhotoSourcePickerProps) {
  const [photos, setPhotos] = useState<UnsplashPhoto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAIDialog, setShowAIDialog] = useState(false);
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();

  // Load initial photos based on event type
  useEffect(() => {
    const loadInitialPhotos = async () => {
      const query = eventType || "event";
      setIsSearching(true);
      try {
        const response = await fetch(`/api/unsplash/search?query=${encodeURIComponent(query)}&per_page=12&page=1`);
        const data = await response.json();
        const sortedPhotos = sortPhotosByAspectRatio(data.photos || []);
        setPhotos(sortedPhotos);
        setCurrentPage(1);
      } catch (error) {
        console.error("Failed to load photos:", error);
      } finally {
        setIsSearching(false);
      }
    };
    loadInitialPhotos();
  }, [eventType]);

  const handleShuffle = async () => {
    if (photos.length === 0) return;
    
    // Move to next image in the current set
    const nextIndex = (currentIndex + 1) % photos.length;
    const nextPhoto = photos[nextIndex];
    setCurrentIndex(nextIndex);
    
    // Apply the next photo to the preview
    await handlePhotoSelect(nextPhoto);
    
    // If we've cycled through all, fetch a new page
    if (nextIndex === 0 && photos.length > 0) {
      const query = eventType || "event";
      const nextPage = currentPage + 1;
      try {
        const response = await fetch(`/api/unsplash/search?query=${encodeURIComponent(query)}&per_page=12&page=${nextPage}`);
        const data = await response.json();
        if (data.photos && data.photos.length > 0) {
          const sortedPhotos = sortPhotosByAspectRatio(data.photos);
          setPhotos(sortedPhotos);
          setCurrentPage(nextPage);
        } else {
          // Loop back to page 1
          const response2 = await fetch(`/api/unsplash/search?query=${encodeURIComponent(query)}&per_page=12&page=1`);
          const data2 = await response2.json();
          const sortedPhotos = sortPhotosByAspectRatio(data2.photos || []);
          setPhotos(sortedPhotos);
          setCurrentPage(1);
        }
      } catch (error) {
        console.error("Failed to load more photos:", error);
      }
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const response = await fetch(`/api/unsplash/search?query=${encodeURIComponent(searchQuery)}&per_page=12&page=1`);
      const data = await response.json();
      const sortedPhotos = sortPhotosByAspectRatio(data.photos || []);
      setPhotos(sortedPhotos);
      setCurrentPage(1);
      setShowSearchDialog(false);
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handlePhotoSelect = async (photo: UnsplashPhoto) => {
    // Track download as required by Unsplash API
    try {
      await fetch('/api/unsplash/track-download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ downloadLocation: photo.downloadLocation }),
      });
    } catch (error) {
      console.error("Failed to track download:", error);
    }
    onPhotoSelect(photo.urls.regular, 'unsplash');
  };

  const handleAIGenerate = () => {
    if (!aiPrompt.trim()) return;
    onAIGenerate(aiPrompt);
    setShowAIDialog(false);
  };

  useEffect(() => {
    if (showAIDialog && !aiPrompt) {
      setAiPrompt(`Create an event cover image for "${eventTitle}" which is a ${eventType}. The image should be visually striking, professional, and appropriate for the event type.`);
    }
  }, [showAIDialog, eventTitle, eventType, aiPrompt]);

  useEffect(() => {
    if (showSearchDialog && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [showSearchDialog]);

  const SearchDialogContent = () => (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Input
          ref={searchInputRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Search photos..."
          className="flex-1 bg-[#2a2a2a] border-[#444] text-white placeholder:text-[#666]"
          data-testid="input-unsplash-search"
        />
        <Button
          onClick={handleSearch}
          disabled={isSearching || !searchQuery.trim()}
          className="bg-white hover:bg-white/90 text-black"
          data-testid="button-unsplash-search"
        >
          {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );

  const AIDialogContent = () => (
    <div className="flex flex-col gap-4">
      <Textarea
        value={aiPrompt}
        onChange={(e) => setAiPrompt(e.target.value)}
        placeholder="Describe the image you want to generate..."
        className="min-h-[120px] bg-[#2a2a2a] border-[#444] text-white placeholder:text-[#666] resize-none"
        data-testid="input-ai-prompt"
      />
      <Button
        onClick={handleAIGenerate}
        disabled={isGenerating || !aiPrompt.trim()}
        className="w-full bg-white hover:bg-white/90 text-black h-12"
        data-testid="button-generate-ai"
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Wand2 className="w-4 h-4 mr-2" />
            Generate Image
          </>
        )}
      </Button>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Photo Grid - shown by default */}
      <div className="relative">
        {isSearching && (
          <div className="absolute inset-0 bg-black/50 z-10 flex items-center justify-center rounded-lg">
            <Loader2 className="w-6 h-6 text-white animate-spin" />
          </div>
        )}
        {photos.length > 0 ? (
          <div className="grid grid-cols-4 gap-1.5">
            {photos.slice(0, 8).map((photo) => (
              <button
                key={photo.id}
                onClick={() => handlePhotoSelect(photo)}
                className="aspect-square rounded-lg overflow-hidden hover:ring-2 hover:ring-white transition-all"
                data-testid={`unsplash-photo-${photo.id}`}
              >
                <img
                  src={photo.urls.small}
                  alt={photo.alt}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-24 text-[#666] rounded-lg bg-[#2a2a2a]">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            <span className="text-sm">Loading photos...</span>
          </div>
        )}
      </div>

      {/* Action Row: Randomize + Secondary Options */}
      <div className="flex items-center gap-2">
        <Button
          onClick={handleShuffle}
          disabled={isSearching || photos.length === 0}
          className="flex-1 bg-[#2a2a2a] hover:bg-[#333] text-white border border-[#444] h-10"
          data-testid="button-shuffle-photos"
        >
          <Shuffle className="w-4 h-4 mr-2" />
          Shuffle
        </Button>
        <Button
          onClick={() => setShowSearchDialog(true)}
          variant="outline"
          className="h-10 px-3 bg-[#2a2a2a] border-[#444] hover:bg-[#333] text-white"
          data-testid="button-search-photos"
        >
          <Search className="w-4 h-4" />
        </Button>
        <Button
          onClick={onUploadClick}
          variant="outline"
          className="h-10 px-3 bg-[#2a2a2a] border-[#444] hover:bg-[#333] text-white"
          data-testid="button-source-upload"
        >
          <Upload className="w-4 h-4" />
        </Button>
        <Button
          onClick={() => setShowAIDialog(true)}
          variant="outline"
          className="h-10 px-3 bg-[#2a2a2a] border-[#444] hover:bg-[#333] text-white"
          data-testid="button-source-ai"
        >
          <Wand2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Attribution */}
      <p className="text-[10px] text-[#555] text-center">
        Photos by <a href="https://unsplash.com?utm_source=buzz&utm_medium=referral" target="_blank" rel="noopener noreferrer" className="underline">Unsplash</a>
      </p>

      {/* Search Dialog */}
      {isMobile ? (
        <Drawer open={showSearchDialog} onOpenChange={setShowSearchDialog}>
          <DrawerContent className="bg-[#1a1a1a] border-t border-white/10">
            <DrawerHeader className="border-b border-white/10 pb-4">
              <DrawerTitle className="text-white founders-grotesk">Search Photos</DrawerTitle>
            </DrawerHeader>
            <div className="p-4">
              <SearchDialogContent />
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
          <DialogContent className="bg-[#1a1a1a] border-white/10 text-white max-w-sm">
            <DialogHeader>
              <DialogTitle className="founders-grotesk">Search Photos</DialogTitle>
            </DialogHeader>
            <SearchDialogContent />
          </DialogContent>
        </Dialog>
      )}

      {/* AI Generate Dialog */}
      {isMobile ? (
        <Drawer open={showAIDialog} onOpenChange={setShowAIDialog}>
          <DrawerContent className="bg-[#1a1a1a] border-t border-white/10">
            <DrawerHeader className="border-b border-white/10 pb-4">
              <DrawerTitle className="text-white founders-grotesk">Generate with AI</DrawerTitle>
            </DrawerHeader>
            <div className="p-4">
              <AIDialogContent />
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={showAIDialog} onOpenChange={setShowAIDialog}>
          <DialogContent className="bg-[#1a1a1a] border-white/10 text-white max-w-md">
            <DialogHeader>
              <DialogTitle className="founders-grotesk">Generate with AI</DialogTitle>
            </DialogHeader>
            <AIDialogContent />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
