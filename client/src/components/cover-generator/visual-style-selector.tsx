import { Button } from "@/components/ui/button";

interface VisualStyleSelectorProps {
  selectedStyle: "photographic" | "gradient" | "solid" | "ai" | null;
  onStyleChange: (style: "photographic" | "gradient" | "solid" | "ai") => void;
  onPhotoUpload?: (file: File) => void;
  isProcessingUpload?: boolean;
}

export default function VisualStyleSelector({ selectedStyle, onStyleChange }: VisualStyleSelectorProps) {
  const styles = [
    { id: "solid", label: "Solid" },
    { id: "photographic", label: "Photo" },
    { id: "gradient", label: "Gradient" },
    { id: "ai", label: "AI" },
  ] as const;

  return (
    <div className="flex gap-2">
      {styles.map((style) => (
        <Button
          key={style.id}
          onClick={() => onStyleChange(style.id)}
          variant={selectedStyle === style.id ? "outline" : "secondary"}
          className={`px-6 py-3 rounded-full text-[15px] font-medium h-auto min-h-[44px] founders-grotesk transition-all ${
            selectedStyle === style.id
              ? "bg-white text-black border-2 border-white hover:bg-white"
              : "bg-[#1a1a1a] text-[#888] hover:bg-[#2a2a2a] border border-[#333]"
          }`}
        >
          {style.label}
        </Button>
      ))}
    </div>
  );
}
