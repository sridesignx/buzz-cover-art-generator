import { Loader2, Play } from "lucide-react";

interface ImageThumbnailsProps {
  originalImage: string | null;
  processedImage: string | null;
  animatedVideo: string | null;
  isProcessing: boolean;
  isAnimating: boolean;
  selectedImage: 'original' | 'processed' | 'animated';
  onImageSelect: (imageType: 'original' | 'processed' | 'animated') => void;
}

export default function ImageThumbnails({ 
  originalImage, 
  processedImage, 
  animatedVideo,
  isProcessing,
  isAnimating,
  selectedImage, 
  onImageSelect 
}: ImageThumbnailsProps) {
  if (!originalImage) {
    return null; // Don't show thumbnails if no image uploaded
  }

  return (
    <div className="flex gap-3 justify-center mt-4">
      {/* Original Image Thumbnail */}
      <div className="flex flex-col items-center gap-2">
        <button
          onClick={() => onImageSelect('original')}
          className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
            selectedImage === 'original' 
              ? 'border-white shadow-md' 
              : 'border-[#333] hover:border-[#555]'
          }`}
        >
          <img
            src={originalImage}
            alt="Original"
            className="w-full h-full object-cover"
          />
        </button>
        <span className="text-xs text-[#888] founders-grotesk">
          Original
        </span>
      </div>

      {/* Processed Image Thumbnail */}
      <div className="flex flex-col items-center gap-2">
        <button
          onClick={() => processedImage && onImageSelect('processed')}
          disabled={isProcessing || !processedImage}
          className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
            selectedImage === 'processed' 
              ? 'border-white shadow-md' 
              : 'border-[#333] hover:border-[#555]'
          } ${(isProcessing || !processedImage) ? 'cursor-not-allowed' : 'cursor-pointer'}`}
        >
          {isProcessing ? (
            <div className="w-full h-full bg-[#1a1a1a] flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-[#888] animate-spin" />
            </div>
          ) : processedImage ? (
            <img
              src={processedImage}
              alt="Text removed"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-[#1a1a1a] flex items-center justify-center">
              <span className="text-xs text-[#555]">—</span>
            </div>
          )}
        </button>
        <span className="text-xs text-[#888] founders-grotesk">
          Text removed
        </span>
      </div>

      {/* Animated Video Thumbnail */}
      <div className="flex flex-col items-center gap-2">
        <button
          onClick={() => animatedVideo && onImageSelect('animated')}
          disabled={!animatedVideo && isAnimating}
          className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
            selectedImage === 'animated' 
              ? 'border-white shadow-md' 
              : 'border-[#333] hover:border-[#555]'
          } ${(!animatedVideo && isAnimating) ? 'cursor-not-allowed' : 'cursor-pointer'}`}
        >
          {animatedVideo ? (
            <div className="relative w-full h-full">
              <video
                src={animatedVideo}
                className="w-full h-full object-cover"
                muted
                loop
                playsInline
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                <Play className="w-6 h-6 text-white fill-white" />
              </div>
            </div>
          ) : isAnimating ? (
            <div className="w-full h-full bg-[#1a1a1a] flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-[#888] animate-spin" />
            </div>
          ) : (
            <div className="w-full h-full bg-[#1a1a1a] flex items-center justify-center">
              <span className="text-xs text-[#555]">—</span>
            </div>
          )}
        </button>
        <span className="text-xs text-[#888] founders-grotesk">
          Animated
        </span>
      </div>
    </div>
  );
}