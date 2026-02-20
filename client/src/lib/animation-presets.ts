export interface AnimationPreset {
  id: string;
  name: string;
  description: string;
  previewColor: string;
  defaultPrimaryColor: string;
  defaultBackgroundColor: string;
}

export const ANIMATION_PRESETS: AnimationPreset[] = [
  {
    id: 'kinetic',
    name: 'Kinetic',
    description: 'High energy scrolling marquee',
    previewColor: '#CCFF00', // Lime
    defaultPrimaryColor: '#CCFF00',
    defaultBackgroundColor: '#000000',
  },
  {
    id: 'float',
    name: 'Balloon',
    description: 'Shiny 3D inflated text',
    previewColor: '#FF4081',
    defaultPrimaryColor: '#FF4081',
    defaultBackgroundColor: '#FFE6F0',
  },
  {
    id: 'glitch',
    name: 'Glitch',
    description: 'Cyberpunk distortion',
    previewColor: '#FF0055', // Neon Red/Pink
    defaultPrimaryColor: '#00FFFF',
    defaultBackgroundColor: '#050505',
  },
  {
    id: 'neon',
    name: 'Neon',
    description: 'Pulsing glow',
    previewColor: '#C026D3', // Purple
    defaultPrimaryColor: '#E879F9',
    defaultBackgroundColor: '#111111',
  }
];

