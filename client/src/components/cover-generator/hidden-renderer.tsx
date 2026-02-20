import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import CoverPreview, { type CoverPreviewRef } from "./cover-preview";
import { renderMessageToCanvas } from "@/lib/export-utils";

export interface HiddenRendererRef {
  generateImages: (targetRatio: '1:1' | '9:16') => Promise<{ coverBlob: Blob; messageBlob: Blob }>;
}

interface HiddenRendererProps {
  imageUrl: string;
  title: string;
  selectedStyle: any;
  settings: any;
  videoUrl?: string;
  logoUrl?: string;
  eventDate?: string;
  eventTime?: string;
  eventVenue?: string;
  layout?: any;
  messageText: string;
}

const HiddenRenderer = forwardRef<HiddenRendererRef, HiddenRendererProps>(({
  imageUrl, title, selectedStyle, settings, videoUrl, logoUrl, eventDate, eventTime, eventVenue, layout, messageText
}, ref) => {
  const [renderRatio, setRenderRatio] = useState<'1:1' | '9:16'>('1:1');
  const [isRendering, setIsRendering] = useState(false);
  const coverPreviewRef = useRef<CoverPreviewRef>(null);
  const messageCanvasRef = useRef<HTMLCanvasElement>(null);
  const resolveRef = useRef<((value: { coverBlob: Blob; messageBlob: Blob }) => void) | null>(null);

  useImperativeHandle(ref, () => ({
    generateImages: (targetRatio) => {
      return new Promise((resolve) => {
        resolveRef.current = resolve;
        setRenderRatio(targetRatio);
        setIsRendering(true);
      });
    }
  }));

  const handleDrawComplete = () => {
    if (!isRendering || !resolveRef.current) return;

    // Wait a tick to ensure canvas is fully updated?
    setTimeout(() => {
        const coverCanvas = coverPreviewRef.current?.getCanvas();
        if (!coverCanvas) return;

        coverCanvas.toBlob((coverBlob) => {
            const msgCanvas = messageCanvasRef.current;
            if (!msgCanvas || !coverBlob) {
                // Fallback or error?
                return; 
            }

            // Render Message
            const width = coverCanvas.width;
            const height = coverCanvas.height;
            msgCanvas.width = width;
            msgCanvas.height = height;
            
            const ctx = msgCanvas.getContext('2d');
            if (ctx) {
                renderMessageToCanvas(ctx, width, height, messageText, settings, selectedStyle);
                msgCanvas.toBlob((messageBlob) => {
                    if (messageBlob && resolveRef.current) {
                        resolveRef.current({ coverBlob, messageBlob });
                        resolveRef.current = null;
                        setIsRendering(false);
                    }
                }, 'image/png');
            }
        }, 'image/png');
    }, 50);
  };

  if (!isRendering) return null;

  return (
    <div style={{ position: 'absolute', left: '-9999px', top: '-9999px', visibility: 'hidden' }}>
      <CoverPreview
        key={renderRatio} // Force remount on ratio change
        ref={coverPreviewRef}
        imageUrl={imageUrl}
        title={title}
        isGenerating={false}
        selectedStyle={selectedStyle}
        settings={settings}
        videoUrl={videoUrl}
        logoUrl={logoUrl}
        eventDate={eventDate}
        eventTime={eventTime}
        eventVenue={eventVenue}
        layout={layout}
        aspectRatio={renderRatio}
        onDrawComplete={handleDrawComplete}
        // Don't show video, just image for export
        showVideo={false}
      />
      <canvas ref={messageCanvasRef} />
    </div>
  );
});

export default HiddenRenderer;


