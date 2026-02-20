import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RotateCcw, FileText, Sun, Moon } from "lucide-react";

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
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
    coverInfoStyle: "flip" | "page";
    theme: "dark" | "light";
    aspectRatio: '1:1' | '9:16';
  };
  onSettingsChange: (settings: any) => void;
}

export default function SettingsPanel({ isOpen, onClose, settings, onSettingsChange }: SettingsPanelProps) {
  const isLight = settings.theme === "light";
  
  const bgClass = isLight ? "bg-white border-[#ddd]" : "bg-[#1a1a1a] border-[#333]";
  const titleClass = isLight ? "text-black" : "text-white";
  const labelClass = isLight ? "text-[#666]" : "text-[#888]";
  const descClass = isLight ? "text-[#888]" : "text-[#666]";
  const borderClass = isLight ? "border-[#ddd]" : "border-[#333]";
  const selectedBtnClass = isLight ? "bg-black text-white" : "bg-white text-black";
  const unselectedBtnClass = isLight 
    ? "bg-[#f0f0f0] text-[#666] border border-[#ddd] hover:border-[#999]" 
    : "bg-[#2a2a2a] text-[#888] border border-[#333] hover:border-[#555]";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={`
        fixed z-50 grid w-full max-w-md gap-4 ${bgClass} shadow-lg duration-200 p-6 transition-colors
        
        md:left-[50%] md:top-[50%] md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-lg
        md:data-[state=open]:animate-in md:data-[state=closed]:animate-out 
        md:data-[state=closed]:fade-out-0 md:data-[state=open]:fade-in-0
        md:data-[state=closed]:zoom-out-95 md:data-[state=open]:zoom-in-95
        md:data-[state=closed]:slide-out-to-left-1/2 md:data-[state=closed]:slide-out-to-top-[48%] 
        md:data-[state=open]:slide-in-from-left-1/2 md:data-[state=open]:slide-in-from-top-[48%]
        
        max-md:left-0 max-md:right-0 max-md:bottom-0 max-md:translate-x-0 max-md:translate-y-0
        max-md:rounded-t-lg max-md:rounded-b-none max-md:border-b-0
        max-md:data-[state=open]:animate-in max-md:data-[state=closed]:animate-out
        max-md:data-[state=closed]:fade-out-0 max-md:data-[state=open]:fade-in-0
        max-md:data-[state=closed]:slide-out-to-bottom max-md:data-[state=open]:slide-in-from-bottom
      `}>
        <DialogHeader className="pb-4">
          <DialogTitle className={`text-xl font-medium founders-grotesk ${titleClass}`}>Settings</DialogTitle>
        </DialogHeader>

        {/* Cover Info Style Toggle */}
        <div className="space-y-3">
          <Label className={`block text-sm font-medium founders-grotesk ${labelClass}`}>Additional Info Layout</Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onSettingsChange({ ...settings, coverInfoStyle: "flip" });
              }}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                settings.coverInfoStyle === "flip" ? selectedBtnClass : unselectedBtnClass
              }`}
              data-testid="cover-info-style-flip"
            >
              <RotateCcw className="w-4 h-4" />
              Card Flip
            </button>
            <button
              onClick={() => {
                onSettingsChange({ ...settings, coverInfoStyle: "page" });
              }}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                settings.coverInfoStyle === "page" ? selectedBtnClass : unselectedBtnClass
              }`}
              data-testid="cover-info-style-page"
            >
              <FileText className="w-4 h-4" />
              Side Page
            </button>
          </div>
          <p className={`text-xs founders-grotesk ${descClass}`}>
            {settings.coverInfoStyle === "flip" 
              ? "Flip the cover to reveal event details on the back"
              : "Show event details on a separate page beside the cover"
            }
          </p>
        </div>

        {/* Aspect Ratio Toggle */}
        <div className={`space-y-3 pt-4 border-t ${borderClass}`}>
          <Label className={`block text-sm font-medium founders-grotesk ${labelClass}`}>Dimensions</Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onSettingsChange({ ...settings, aspectRatio: "1:1" })}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                settings.aspectRatio === "1:1" ? selectedBtnClass : unselectedBtnClass
              }`}
            >
              Square (1:1)
            </button>
            <button
              onClick={() => onSettingsChange({ ...settings, aspectRatio: "9:16" })}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                settings.aspectRatio === "9:16" ? selectedBtnClass : unselectedBtnClass
              }`}
            >
              Portrait (9:16)
            </button>
          </div>
        </div>

        {/* Theme Toggle */}
        <div className={`space-y-3 pt-4 border-t ${borderClass}`}>
          <Label className={`block text-sm font-medium founders-grotesk ${labelClass}`}>Appearance</Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onSettingsChange({ ...settings, theme: "light" });
              }}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                settings.theme === "light" ? selectedBtnClass : unselectedBtnClass
              }`}
              data-testid="theme-light"
            >
              <Sun className="w-4 h-4" />
              Light
            </button>
            <button
              onClick={() => {
                onSettingsChange({ ...settings, theme: "dark" });
              }}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium founders-grotesk transition-all ${
                settings.theme === "dark" ? selectedBtnClass : unselectedBtnClass
              }`}
              data-testid="theme-dark"
            >
              <Moon className="w-4 h-4" />
              Dark
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
