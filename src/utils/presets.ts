export type AspectRatioId = '16:9' | '9:16' | '1:1' | '4:5';

export interface AspectRatioSpec {
  id: AspectRatioId;
  label: string;
  platform: string;
  width: number;
  height: number;
}

export const ASPECT_RATIOS: Record<AspectRatioId, AspectRatioSpec> = {
  '16:9': { id: '16:9', label: '16:9', platform: 'YouTube / Wide', width: 1280, height: 720 },
  '9:16': { id: '9:16', label: '9:16', platform: 'TikTok / Reels', width: 720, height: 1280 },
  '1:1': { id: '1:1', label: '1:1', platform: 'Square Loop', width: 1080, height: 1080 },
  '4:5': { id: '4:5', label: '4:5', platform: 'Portrait Feed', width: 960, height: 1200 },
};

export type VisualizerStyle =
  | 'crt-scope'
  | 'vinyl-deck'
  | 'topo-waves'
  | 'bass-bloom'
  | 'bars'
  | 'radial'
  | 'mirrored-bars'
  | 'particles';

export type OverlayPresetPosition = 'bottom-left' | 'bottom-center' | 'top-left' | 'center' | 'custom';

export interface VisualizerOptions {
  style: VisualizerStyle;
  barWidth: number;
  density: number; // 0.1 to 1.0
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  sensitivity: number; // 1.0 to 5.0
  glowEnabled: boolean;
}

export interface TrackOverlaySettings {
  title: string;
  artist: string;
  showOverlay: boolean;
  showCoverInCard: boolean;
  positionPreset: OverlayPresetPosition;
  // Normalized coordinates (0.08 .. 0.92) used when dragging or preset-mapped
  x: number;
  y: number;
}

export interface ColorPalettePreset {
  name: string;
  primary: string;
  secondary: string;
  background: string;
}

export const STUDIO_PALETTES: ColorPalettePreset[] = [
  { name: 'CRT Phosphor', primary: '#7cf29c', secondary: '#2dd4bf', background: '#0c120e' },
  { name: 'Amber Tube', primary: '#f5a623', secondary: '#e85d3f', background: '#14110e' },
  { name: 'Warm Cream', primary: '#b45309', secondary: '#1c1917', background: '#f2eadc' },
  { name: 'Terracotta', primary: '#e07a5f', secondary: '#f2cc8f', background: '#1b1715' },
  { name: 'Brass & Slate', primary: '#d4a359', secondary: '#94a3b8', background: '#13161a' },
  { name: 'Sage Parchment', primary: '#3d6b52', secondary: '#9e5a3c', background: '#ebe4d5' },
  { name: 'Copper Tape', primary: '#d97736', secondary: '#f4d3a1', background: '#181310' },
  { name: 'Indigo Vinyl', primary: '#7da1d4', secondary: '#e2b487', background: '#10141c' },
  { name: 'Espresso Mono', primary: '#f3ede2', secondary: '#a89b88', background: '#161311' },
];

export const DEFAULT_OPTIONS: VisualizerOptions = {
  style: 'crt-scope',
  barWidth: 4,
  density: 0.65,
  primaryColor: '#f5a623',
  secondaryColor: '#e85d3f',
  backgroundColor: '#14110e',
  sensitivity: 2.0,
  glowEnabled: true,
};

export const DEFAULT_OVERLAY: TrackOverlaySettings = {
  title: '',
  artist: '',
  showOverlay: true,
  showCoverInCard: true,
  positionPreset: 'bottom-left',
  x: 0.06,
  y: 0.86,
};

const VALID_STYLES = new Set<VisualizerStyle>([
  'crt-scope',
  'vinyl-deck',
  'topo-waves',
  'bass-bloom',
  'bars',
  'radial',
  'mirrored-bars',
  'particles',
]);

const VALID_RATIOS = new Set<AspectRatioId>(['16:9', '9:16', '1:1', '4:5']);

const isHexColor = (val: string | null): val is string =>
  Boolean(val && /^#[0-9a-fA-F]{6}$/.test(val));

export interface ParsedPresetState {
  options: VisualizerOptions;
  aspectRatio: AspectRatioId;
  showWatermark: boolean;
}

export function readPresetFromUrl(): ParsedPresetState {
  if (typeof window === 'undefined') {
    return { options: DEFAULT_OPTIONS, aspectRatio: '16:9', showWatermark: true };
  }

  const params = new URLSearchParams(window.location.search);
  const styleParam = params.get('style') as VisualizerStyle | null;
  const ratioParam = params.get('ratio') as AspectRatioId | null;
  const primary = params.get('primary');
  const secondary = params.get('secondary');
  const bg = params.get('bg');
  const sens = parseFloat(params.get('sens') ?? '');
  const dens = parseFloat(params.get('dens') ?? '');
  const bw = parseInt(params.get('bw') ?? '', 10);
  const glow = params.get('glow');
  const wm = params.get('wm');

  return {
    options: {
      style: styleParam && VALID_STYLES.has(styleParam) ? styleParam : DEFAULT_OPTIONS.style,
      primaryColor: isHexColor(primary) ? primary : DEFAULT_OPTIONS.primaryColor,
      secondaryColor: isHexColor(secondary) ? secondary : DEFAULT_OPTIONS.secondaryColor,
      backgroundColor: isHexColor(bg) ? bg : DEFAULT_OPTIONS.backgroundColor,
      sensitivity: Number.isFinite(sens) ? Math.min(5, Math.max(1, sens)) : DEFAULT_OPTIONS.sensitivity,
      density: Number.isFinite(dens) ? Math.min(1, Math.max(0.1, dens)) : DEFAULT_OPTIONS.density,
      barWidth: Number.isFinite(bw) ? Math.min(12, Math.max(1, bw)) : DEFAULT_OPTIONS.barWidth,
      glowEnabled: glow === '0' ? false : glow === '1' ? true : DEFAULT_OPTIONS.glowEnabled,
    },
    aspectRatio: ratioParam && VALID_RATIOS.has(ratioParam) ? ratioParam : '16:9',
    showWatermark: wm === '0' ? false : true,
  };
}

export function buildPresetShareUrl(
  options: VisualizerOptions,
  aspectRatio: AspectRatioId,
  showWatermark: boolean
): string {
  const url = new URL(window.location.href);
  url.hash = '';
  const params = new URLSearchParams();
  params.set('style', options.style);
  params.set('ratio', aspectRatio);
  params.set('primary', options.primaryColor);
  params.set('secondary', options.secondaryColor);
  params.set('bg', options.backgroundColor);
  params.set('sens', options.sensitivity.toFixed(1));
  params.set('dens', options.density.toFixed(2));
  params.set('bw', String(options.barWidth));
  params.set('glow', options.glowEnabled ? '1' : '0');
  params.set('wm', showWatermark ? '1' : '0');
  url.search = params.toString();
  return url.toString();
}
