import { motion, useMotionValue, useTransform } from "framer-motion";
import { getFontFamily } from "@/lib/fonts";
import { type AnimationPreset } from "@/lib/animation-presets";

interface AnimatedCoverProps {
  presetId: string;
  title: string;
  date?: string;
  venue?: string;
  primaryColor: string;
  backgroundColor: string;
  fontId: string;
}

interface CoverProps {
  title: string;
  date?: string;
  venue?: string;
  primaryColor: string;
  backgroundColor: string;
  fontFamily: string;
}

// --- Kinetic ---
const KineticCover = ({ title, date, venue, primaryColor, backgroundColor, fontFamily }: CoverProps) => {
  return (
    <div className="w-full h-full overflow-hidden relative flex flex-col justify-center" style={{ backgroundColor }}>
      <div className="absolute inset-0 flex flex-col justify-center gap-4 rotate-[-15deg] scale-150 opacity-30 pointer-events-none select-none">
         {/* Background Marquees */}
         {[1, 2, 3, 4, 5, 6].map((i) => (
            <motion.div
              key={i}
              className="whitespace-nowrap text-[80px] font-bold uppercase"
              style={{ color: primaryColor, fontFamily }}
              animate={{ x: i % 2 === 0 ? ["0%", "-50%"] : ["-50%", "0%"] }}
              transition={{ repeat: Infinity, ease: "linear", duration: 10 + i }}
            >
              {[...Array(10)].map((_, j) => (
                <span key={j} className="mx-4">{title}</span>
              ))}
            </motion.div>
         ))}
      </div>
      
      {/* Main Content */}
      <div className="relative z-10 text-center p-8">
        <h1 
            className="text-6xl md:text-7xl font-black uppercase leading-[0.9] mb-4 break-words"
            style={{ color: primaryColor, fontFamily, textShadow: `4px 4px 0px ${backgroundColor}, 6px 6px 0px ${primaryColor}40` }}
        >
          {title}
        </h1>
        {(date || venue) && (
            <div className="text-xl font-bold uppercase tracking-widest mt-4" style={{ color: primaryColor, fontFamily }}>
                {date} {venue ? `• ${venue}` : ''}
            </div>
        )}
      </div>
    </div>
  );
};

// --- Balloon (formerly Float) ---
const FloatCover = ({ title, date, venue, primaryColor, backgroundColor, fontFamily }: CoverProps) => {
  return (
    <div 
        className="w-full h-full flex flex-col items-center justify-center overflow-hidden"
        style={{ backgroundColor }}
    >
      <style>
        {`
          @keyframes float-bob {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50% { transform: translateY(-20px) rotate(2deg); }
          }
        `}
      </style>
      <div 
        className="relative z-10 p-8 text-center"
        style={{ animation: 'float-bob 6s ease-in-out infinite' }}
      >
        <h1 
            className="text-7xl md:text-8xl font-black mb-4 tracking-tighter"
            style={{ 
                fontFamily,
                color: 'transparent',
                backgroundImage: `radial-gradient(circle at 30% 30%, #ffffff 0%, ${primaryColor} 50%, #000000 150%)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                filter: 'drop-shadow(0 20px 20px rgba(0,0,0,0.3))'
            }}
        >
          {title}
        </h1>
        {(date || venue) && (
            <div 
                className="text-xl font-bold uppercase tracking-widest mt-4"
                style={{ color: primaryColor, fontFamily, opacity: 0.8 }}
            >
                {date} {venue ? `• ${venue}` : ''}
            </div>
        )}
      </div>
    </div>
  );
};

// --- Glitch ---
const GlitchCover = ({ title, date, venue, primaryColor, backgroundColor, fontFamily }: CoverProps) => {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center overflow-hidden" style={{ backgroundColor }}>
        <style>
            {`
            @keyframes glitch {
              0% { clip-path: inset(40% 0 61% 0); transform: translate(-2px, 2px); }
              20% { clip-path: inset(92% 0 1% 0); transform: translate(0px, 0px); }
              40% { clip-path: inset(43% 0 1% 0); transform: translate(-2px, -2px); }
              60% { clip-path: inset(25% 0 58% 0); transform: translate(2px, 2px); }
              80% { clip-path: inset(54% 0 7% 0); transform: translate(-2px, 2px); }
              100% { clip-path: inset(58% 0 43% 0); transform: translate(2px, -2px); }
            }
            .glitch-text::before, .glitch-text::after {
                content: attr(data-text);
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
            }
            .glitch-text::before {
                left: 2px;
                text-shadow: -1px 0 #ff00c1;
                clip-path: inset(44% 0 61% 0);
                animation: glitch 3s infinite linear alternate-reverse;
            }
            .glitch-text::after {
                left: -2px;
                text-shadow: -1px 0 #00fff9;
                clip-path: inset(44% 0 61% 0);
                animation: glitch 2s infinite linear alternate-reverse;
            }
            `}
        </style>
        <div className="relative text-center p-8 z-10">
            <h1 
                className="glitch-text text-6xl md:text-7xl font-black uppercase mb-6 relative"
                data-text={title}
                style={{ color: primaryColor, fontFamily }}
            >
                {title}
            </h1>
            {(date || venue) && (
                <div className="text-xl font-mono" style={{ color: primaryColor, fontFamily, opacity: 0.8 }}>
                    {date} {venue ? ` // ${venue}` : ''}
                </div>
            )}
        </div>
    </div>
  );
};

// --- Neon ---
const NeonCover = ({ title, date, venue, primaryColor, backgroundColor, fontFamily }: CoverProps) => {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center overflow-hidden" style={{ backgroundColor }}>
       <style>
         {`
           @keyframes pulse-glow {
             0%, 100% { text-shadow: 0 0 10px ${primaryColor}, 0 0 20px ${primaryColor}, 0 0 40px ${primaryColor}; opacity: 1; }
             50% { text-shadow: 0 0 5px ${primaryColor}, 0 0 10px ${primaryColor}, 0 0 20px ${primaryColor}; opacity: 0.8; }
           }
           @keyframes border-pulse {
              0%, 100% { box-shadow: 0 0 10px ${primaryColor}, inset 0 0 10px ${primaryColor}; border-color: ${primaryColor}; }
              50% { box-shadow: 0 0 20px ${primaryColor}, inset 0 0 20px ${primaryColor}; border-color: ${primaryColor}; }
           }
         `}
       </style>
       <div 
         className="border-4 p-8 md:p-12 max-w-[90%] text-center rounded-xl z-10 bg-black/20 backdrop-blur-sm"
         style={{ animation: 'border-pulse 2s infinite ease-in-out', borderColor: primaryColor }}
       >
         <h1 
            className="text-5xl md:text-7xl font-bold uppercase mb-4"
            style={{ color: '#fff', fontFamily, animation: 'pulse-glow 2s infinite ease-in-out' }}
         >
           {title}
         </h1>
         {(date || venue) && (
            <div 
                className="text-xl uppercase tracking-widest"
                style={{ color: '#fff', fontFamily, textShadow: `0 0 10px ${primaryColor}` }}
            >
                {date} {venue ? `• ${venue}` : ''}
            </div>
         )}
       </div>
    </div>
  );
};

export default function AnimatedCover({
  presetId,
  title,
  date,
  venue,
  primaryColor,
  backgroundColor,
  fontId,
}: AnimatedCoverProps) {
  const fontFamily = getFontFamily(fontId);

  switch (presetId) {
    case 'kinetic':
      return <KineticCover {...{ title, date, venue, primaryColor, backgroundColor, fontFamily }} />;
    case 'float':
      return <FloatCover {...{ title, date, venue, primaryColor, backgroundColor, fontFamily }} />;
    case 'glitch':
      return <GlitchCover {...{ title, date, venue, primaryColor, backgroundColor, fontFamily }} />;
    case 'neon':
      return <NeonCover {...{ title, date, venue, primaryColor, backgroundColor, fontFamily }} />;
    default:
      return <KineticCover {...{ title, date, venue, primaryColor, backgroundColor, fontFamily }} />;
  }
}

