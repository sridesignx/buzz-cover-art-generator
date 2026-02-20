import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Download, Instagram, Image as ImageIcon } from "lucide-react";

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onShare: (platform: 'download' | 'instagram-story' | 'instagram-post') => void;
  isProcessing: boolean;
}

export function ShareDialog({ open, onOpenChange, onShare, isProcessing }: ShareDialogProps) {
  const isMobile = useIsMobile();

  const content = (
    <div className="grid gap-4 py-4">
      <Button 
        onClick={() => onShare('download')} 
        disabled={isProcessing}
        className="w-full justify-start h-auto py-4 text-left"
        variant="outline"
      >
        <div className="bg-black/5 dark:bg-white/10 p-3 rounded-full mr-4 text-black dark:text-white">
            <Download className="w-5 h-5" />
        </div>
        <div>
            <div className="font-medium text-black dark:text-white">Download All</div>
            <div className="text-xs text-gray-500">Save cover and message to photos</div>
        </div>
      </Button>

      <Button 
        onClick={() => onShare('instagram-story')} 
        disabled={isProcessing}
        className="w-full justify-start h-auto py-4 text-left"
        variant="outline"
      >
        <div className="bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 p-3 rounded-full mr-4 text-white">
            <Instagram className="w-5 h-5" />
        </div>
        <div>
            <div className="font-medium text-black dark:text-white">Instagram Story</div>
            <div className="text-xs text-gray-500">Formatted for 9:16 vertical layout</div>
        </div>
      </Button>

      <Button 
        onClick={() => onShare('instagram-post')} 
        disabled={isProcessing}
        className="w-full justify-start h-auto py-4 text-left"
        variant="outline"
      >
        <div className="bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 p-3 rounded-full mr-4 text-white">
            <ImageIcon className="w-5 h-5" />
        </div>
        <div>
            <div className="font-medium text-black dark:text-white">Instagram Post</div>
            <div className="text-xs text-gray-500">Formatted for 1:1 square layout</div>
        </div>
      </Button>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Share Invite</DrawerTitle>
            <DrawerDescription>Choose how you want to share your creation</DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-8">
            {content}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Share Invite</DialogTitle>
          <DialogDescription>Choose how you want to share your creation</DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}


