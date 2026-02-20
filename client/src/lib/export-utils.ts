import { getFontFamily } from "./fonts";

function getContrastYIQ(hexcolor: string) {
  hexcolor = hexcolor.replace("#", "");
  var r = parseInt(hexcolor.substr(0, 2), 16);
  var g = parseInt(hexcolor.substr(2, 2), 16);
  var b = parseInt(hexcolor.substr(4, 2), 16);
  var yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return (yiq >= 128) ? 'black' : 'white';
}

function createGradient(ctx: CanvasRenderingContext2D, width: number, height: number, color1: string, color2: string, direction: string) {
    let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    switch (direction) {
        case 'north': x0 = 0; y0 = height; x1 = 0; y1 = 0; break;
        case 'northeast': x0 = 0; y0 = height; x1 = width; y1 = 0; break;
        case 'east': x0 = 0; y0 = 0; x1 = width; y1 = 0; break;
        case 'southeast': x0 = 0; y0 = 0; x1 = width; y1 = height; break;
        case 'south': x0 = 0; y0 = 0; x1 = 0; y1 = height; break;
        case 'southwest': x0 = width; y0 = 0; x1 = 0; y1 = height; break;
        case 'west': x0 = width; y0 = 0; x1 = 0; y1 = 0; break;
        case 'northwest': x0 = width; y0 = height; x1 = 0; y1 = 0; break;
        default: x0 = 0; y0 = 0; x1 = 0; y1 = height;
    }
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);
    return gradient;
}

export function renderMessageToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  settings: {
    theme: "dark" | "light";
    messageColorMode?: 'theme' | 'cover' | 'contrast';
    solidColor1: string;
    textColor: string;
    fontId: string;
    messageAlign?: 'left' | 'center' | 'right';
    gradientColor1?: string;
    gradientColor2?: string;
    gradientDirection?: string;
  },
  selectedStyle: string | null
) {
  // Determine Colors
  const isLight = settings.theme === 'light';
  const messageColorMode = settings.messageColorMode || 'theme';
  
  let bgColor: string | CanvasGradient = '';
  let textColor = '';
  const isPhoto = selectedStyle === 'photographic' || selectedStyle === 'ai';
  const isGradient = selectedStyle === 'gradient';

  if (messageColorMode === 'theme') {
    bgColor = isLight ? '#ffffff' : '#1a1a1a';
    textColor = isLight ? '#000000' : '#ffffff';
  } else if (messageColorMode === 'cover') {
    if (isPhoto) {
       bgColor = isLight ? '#ffffff' : '#1a1a1a';
       textColor = settings.textColor;
    } else if (isGradient && settings.gradientColor1 && settings.gradientColor2) {
       bgColor = createGradient(ctx, width, height, settings.gradientColor1, settings.gradientColor2, settings.gradientDirection || 'south');
       textColor = settings.textColor;
    } else {
       bgColor = settings.solidColor1;
       textColor = settings.textColor;
    }
  } else { // contrast
    if (isPhoto) {
       bgColor = settings.textColor;
       textColor = getContrastYIQ(settings.textColor);
    } else if (isGradient) {
       bgColor = settings.textColor;
       textColor = settings.gradientColor1 || settings.solidColor1;
    } else {
       bgColor = settings.textColor;
       textColor = settings.solidColor1;
    }
  }

  // Draw Background
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Draw Text
  const fontSize = width * 0.05; // 5% of width
  ctx.font = `${fontSize}px "${getFontFamily(settings.fontId)}"`;
  ctx.fillStyle = textColor;
  ctx.textAlign = settings.messageAlign || 'center';
  ctx.textBaseline = 'middle';

  const x = settings.messageAlign === 'left' ? width * 0.1 : (settings.messageAlign === 'right' ? width * 0.9 : width / 2);
  const maxWidth = width * 0.8;
  const lineHeight = fontSize * 1.8;

  // Text Wrapping (Handle newlines and overflow)
  const lines = text.split('\n');
  
  let finalLines: string[] = [];
  lines.forEach(line => {
      if (!line) { finalLines.push(""); return; }
      
      const lineWords = line.split(' ');
      let currentLine = lineWords[0];

      for (let i = 1; i < lineWords.length; i++) {
          const testLine = currentLine + " " + lineWords[i];
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth) {
              finalLines.push(currentLine);
              currentLine = lineWords[i];
          } else {
              currentLine = testLine;
          }
      }
      finalLines.push(currentLine);
  });

  const totalTextHeight = finalLines.length * lineHeight;
  // Shift up slightly to accommodate RSVP button at bottom
  let startY = (height - totalTextHeight) / 2 - (height * 0.05); 

  finalLines.forEach((line, i) => {
      ctx.fillText(line, x, startY + (i * lineHeight));
  });

  // Draw RSVP Button
  const buttonColor = textColor;
  const buttonTextColor = getContrastYIQ(buttonColor);
  
  const btnW = width * 0.35;
  const btnH = width * 0.12;
  const btnX = (width - btnW) / 2;
  const btnY = startY + totalTextHeight + (height * 0.08);

  // Shadow
  ctx.shadowColor = "rgba(0,0,0,0.2)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;

  ctx.fillStyle = buttonColor;
  // Rounded Rect (Canvas has roundRect in modern browsers, polyfill if needed?)
  // Most modern browsers support it.
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, btnH/2);
    ctx.fill();
  } else {
    ctx.fillRect(btnX, btnY, btnW, btnH); // Fallback
  }

  // Reset shadow for text
  ctx.shadowColor = "transparent";

  // Button Text
  ctx.fillStyle = buttonTextColor;
  ctx.font = `bold ${fontSize * 0.8}px "${getFontFamily(settings.fontId)}"`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("RSVP", width / 2, btnY + btnH / 2);
}

