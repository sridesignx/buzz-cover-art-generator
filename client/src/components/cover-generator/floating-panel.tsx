import { X } from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface FloatingPanelProps {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  theme?: "dark" | "light";
}

export function FloatingPanel({ title, isOpen, onClose, children, theme = "dark" }: FloatingPanelProps) {
  const isMobile = useIsMobile();

  const bgClass = theme === 'light' ? 'bg-white border-[#ddd]' : 'bg-[#1a1a1a] border-[#333]';
  const textClass = theme === 'light' ? 'text-black' : 'text-white';
  const iconClass = theme === 'light' ? 'text-[#666]' : 'text-[#888]';
  const hoverBg = theme === 'light' ? 'hover:bg-black/5' : 'hover:bg-white/10';

  // Mobile: use bottom sheet (Drawer)
  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()} shouldScaleBackground={false}>
        <DrawerContent className={`${bgClass} border-t max-h-[85vh]`}>
          <VisuallyHidden>
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>Panel for {title.toLowerCase()} settings</DrawerDescription>
          </VisuallyHidden>
          <div className="px-4 pt-4 pb-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className={`${textClass} text-base font-medium founders-grotesk`}>{title}</h3>
              <button
                onClick={onClose}
                className={`p-1 rounded-full ${hoverBg} transition-colors`}
                data-testid="button-close-panel"
              >
                <X className={`w-5 h-5 ${iconClass}`} />
              </button>
            </div>
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: use floating panel
  if (!isOpen) return null;

  return (
    <div 
      className={`w-full max-w-md rounded-2xl border p-4 animate-in fade-in slide-in-from-bottom-2 duration-200 shadow-2xl z-30 ${bgClass}`}
      data-testid={`panel-${title.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className={`${textClass} text-base font-medium founders-grotesk`}>{title}</h3>
        <button
          onClick={onClose}
          className={`p-1 rounded-full ${hoverBg} transition-colors`}
          data-testid="button-close-panel"
        >
          <X className={`w-5 h-5 ${iconClass}`} />
        </button>
      </div>
      {children}
    </div>
  );
}
