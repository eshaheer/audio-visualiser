import type { TrackOverlaySettings, VisualizerOptions } from './presets';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseSize: number;
  color: string;
  alpha: number;
}

export interface AudioMetrics {
  subBass: number; // 20Hz - 100Hz
  bass: number; // 20Hz - 250Hz
  mid: number; // 250Hz - 2000Hz
  treble: number; // 2000Hz - 20000Hz
  volume: number;
}

// Helper to compute relative luminance (0 = black, 1 = white) for adaptive contrast
export const getColorLuminance = (hex: string): number => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.1;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(245, 166, 35, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const getAverageFrequency = (
  data: Uint8Array,
  start: number,
  end: number
): number => {
  if (data.length === 0) return 0;
  const safeStart = Math.max(0, start);
  const limit = Math.min(end, data.length);
  if (limit <= safeStart) return data[safeStart] ?? 0;
  let sum = 0;
  for (let i = safeStart; i < limit; i++) {
    sum += data[i];
  }
  return sum / (limit - safeStart);
};

// Calculate normalized audio metrics (0 to 1) using actual Hz bin mapping
export const getAudioMetrics = (
  frequencyData: Uint8Array,
  sampleRate = 44100
): AudioMetrics => {
  const len = frequencyData.length;
  const nyquist = sampleRate / 2;
  const hzPerBin = nyquist / (len || 1);

  const binForHz = (hz: number) =>
    Math.max(0, Math.min(len - 1, Math.round(hz / hzPerBin)));

  const subStart = binForHz(20);
  const subEnd = Math.max(subStart + 1, binForHz(100));
  const bassEnd = Math.max(subEnd + 1, binForHz(250));
  const midEnd = Math.max(bassEnd + 1, binForHz(2000));

  const subBass = getAverageFrequency(frequencyData, subStart, subEnd) / 255;
  const bass = getAverageFrequency(frequencyData, subStart, bassEnd) / 255;
  const mid = getAverageFrequency(frequencyData, bassEnd, midEnd) / 255;
  const treble = getAverageFrequency(frequencyData, midEnd, len) / 255;
  const volume = getAverageFrequency(frequencyData, 0, Math.floor(len * 0.7)) / 255;

  return { subBass, bass, mid, treble, volume };
};

// Draw Background with optional cover-scaled artwork & subtle bass camera zoom
export const drawBackground = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgColor: string,
  bgImage: HTMLImageElement | null,
  bgOpacity: number,
  bgBlur: number,
  cameraZoom = 1
) => {
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  if (bgImage) {
    ctx.globalAlpha = bgOpacity;
    if (bgBlur > 0) {
      ctx.filter = `blur(${bgBlur}px)`;
    }

    const imgRatio = bgImage.width / bgImage.height;
    const canvasRatio = width / height;
    let drawWidth = width;
    let drawHeight = height;

    if (canvasRatio > imgRatio) {
      drawHeight = width / imgRatio;
    } else {
      drawWidth = height * imgRatio;
    }

    drawWidth *= cameraZoom;
    drawHeight *= cameraZoom;
    const offsetX = (width - drawWidth) / 2;
    const offsetY = (height - drawHeight) / 2;

    ctx.drawImage(bgImage, offsetX, offsetY, drawWidth, drawHeight);
  }
  ctx.restore();
};

// =========================================================================
// Studio Theme 1: Oscilloscope CRT
// Warm phosphor-green or amber waveform with graticule grid, glow, scanlines
// =========================================================================
export const drawCrtOscilloscope = (
  ctx: CanvasRenderingContext2D,
  timeData: Uint8Array,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  options: VisualizerOptions
) => {
  const { primaryColor, secondaryColor, sensitivity, glowEnabled, barWidth } = options;
  const metrics = getAudioMetrics(frequencyData);
  const centerY = height / 2;
  const scaleFactor = 0.55 + sensitivity * 0.25;

  ctx.save();

  // Subtle CRT phosphor radial vignette
  const bgVignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.15,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72
  );
  bgVignette.addColorStop(0, hexToRgba(primaryColor, 0.06 + metrics.bass * 0.07));
  bgVignette.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = bgVignette;
  ctx.fillRect(0, 0, width, height);

  // Graticule Grid (Tektronix style)
  const cols = 10;
  const rows = 8;
  ctx.strokeStyle = hexToRgba(primaryColor, 0.11);
  ctx.lineWidth = 1;

  for (let c = 1; c < cols; c++) {
    const x = (width / cols) * c;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const y = (height / rows) * r;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Center crosshairs with precision ticks
  ctx.strokeStyle = hexToRgba(primaryColor, 0.22);
  ctx.beginPath();
  ctx.moveTo(0, centerY);
  ctx.lineTo(width, centerY);
  ctx.moveTo(width / 2, 0);
  ctx.lineTo(width / 2, height);
  ctx.stroke();

  const tickCount = 40;
  for (let t = 0; t <= tickCount; t++) {
    const tx = (width / tickCount) * t;
    ctx.beginPath();
    ctx.moveTo(tx, centerY - 4);
    ctx.lineTo(tx, centerY + 4);
    ctx.stroke();
  }

  // Zero-crossing trigger stabilization so waveform feels locked like a real scope
  let triggerIndex = 0;
  for (let i = 1; i < timeData.length / 2; i++) {
    if (timeData[i - 1] < 128 && timeData[i] >= 128) {
      triggerIndex = i;
      break;
    }
  }
  const sampleWindow = Math.floor(timeData.length * 0.65);
  const sliceWidth = width / (sampleWindow - 1);

  const buildTracePath = (ampScale: number) => {
    ctx.beginPath();
    for (let i = 0; i < sampleWindow; i++) {
      const idx = Math.min(timeData.length - 1, triggerIndex + i);
      const norm = (timeData[idx] - 128) / 128;
      const y = centerY + norm * (height * 0.36) * ampScale;
      const x = i * sliceWidth;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  };

  // Secondary ghost harmonic trace
  ctx.strokeStyle = hexToRgba(secondaryColor, 0.28);
  ctx.lineWidth = Math.max(1, barWidth * 0.55);
  buildTracePath(scaleFactor * 0.72);
  ctx.stroke();

  // Primary phosphor outer glow
  if (glowEnabled) {
    ctx.shadowBlur = 22 + metrics.bass * 18;
    ctx.shadowColor = primaryColor;
  }
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = Math.max(2, barWidth * 0.9);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  buildTracePath(scaleFactor);
  ctx.stroke();

  // Hot white-phosphor core
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 255, 245, 0.65)';
  ctx.lineWidth = Math.max(1, barWidth * 0.28);
  buildTracePath(scaleFactor);
  ctx.stroke();

  // Subtle horizontal CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1.5);
  }

  ctx.restore();
};

// =========================================================================
// Studio Theme 2: Spinning Vinyl Deck
// Physical vinyl record with grooves, cover art center label, tonearm & BPM ring
// =========================================================================
export const drawVinylDeck = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  logoImg: HTMLImageElement | null,
  rotation: number,
  logoOpacity: number,
  options: VisualizerOptions,
  isPlaying: boolean
) => {
  const { primaryColor, secondaryColor, sensitivity, glowEnabled, density } = options;
  const metrics = getAudioMetrics(frequencyData);

  const centerX = width / 2;
  const centerY = height / 2;
  const minDim = Math.min(width, height);
  const pulse = metrics.subBass * 12 * (sensitivity * 0.5);
  const recordRadius = minDim * 0.34 + pulse * 0.35;
  const labelRadius = recordRadius * 0.36;

  ctx.save();

  // 1. Reactive outer frequency ticks around platter
  const tickCount = Math.max(36, Math.floor(120 * density));
  const activeBins = Math.floor(frequencyData.length * 0.45);
  if (glowEnabled) {
    ctx.shadowBlur = 14;
    ctx.shadowColor = primaryColor;
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < tickCount; i++) {
    const angle = (i / tickCount) * Math.PI * 2 - Math.PI / 2;
    const binIdx = Math.floor((i / tickCount) * activeBins);
    const val = (frequencyData[binIdx] || 0) / 255;
    const len = 4 + val * minDim * 0.08 * sensitivity;
    const r1 = recordRadius + 14;
    const r2 = r1 + len;
    ctx.strokeStyle = i % 2 === 0 ? hexToRgba(primaryColor, 0.35 + val * 0.65) : hexToRgba(secondaryColor, 0.25 + val * 0.6);
    ctx.lineWidth = Math.max(1.5, options.barWidth * 0.65);
    ctx.beginPath();
    ctx.moveTo(centerX + Math.cos(angle) * r1, centerY + Math.sin(angle) * r1);
    ctx.lineTo(centerX + Math.cos(angle) * r2, centerY + Math.sin(angle) * r2);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  // 2. Plinth shadow under the vinyl disc
  ctx.beginPath();
  ctx.arc(centerX, centerY + 8, recordRadius + 6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fill();

  // 3. Vinyl record body
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  const vinylGrad = ctx.createRadialGradient(0, 0, labelRadius, 0, 0, recordRadius);
  vinylGrad.addColorStop(0, '#191716');
  vinylGrad.addColorStop(0.55, '#0e0d0c');
  vinylGrad.addColorStop(0.95, '#171513');
  vinylGrad.addColorStop(1, '#26221e');

  ctx.beginPath();
  ctx.arc(0, 0, recordRadius, 0, Math.PI * 2);
  ctx.fillStyle = vinylGrad;
  ctx.fill();

  // Outer rim bevel
  ctx.strokeStyle = 'rgba(255, 245, 230, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rotating specular light sheen (conic illusion via opposing wedges)
  for (let w = 0; w < 2; w++) {
    ctx.save();
    ctx.rotate(w * Math.PI);
    const sheen = ctx.createLinearGradient(0, -recordRadius, recordRadius * 0.6, 0);
    sheen.addColorStop(0, 'rgba(255, 245, 225, 0)');
    sheen.addColorStop(0.5, `rgba(255, 240, 215, ${0.06 + metrics.mid * 0.05})`);
    sheen.addColorStop(1, 'rgba(255, 245, 225, 0)');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, recordRadius - 3, -0.75, -0.15);
    ctx.closePath();
    ctx.fillStyle = sheen;
    ctx.fill();
    ctx.restore();
  }

  // Concentric micro-grooves
  const grooveStep = Math.max(4, (recordRadius - labelRadius) / 26);
  for (let r = labelRadius + 10; r < recordRadius - 6; r += grooveStep) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 245, 230, 0.045)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 4. Center Record Label (Cover Art or Warm Studio Label)
  ctx.beginPath();
  ctx.arc(0, 0, labelRadius, 0, Math.PI * 2);
  ctx.fillStyle = primaryColor;
  ctx.fill();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, labelRadius - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = logoOpacity;
    ctx.drawImage(logoImg, -labelRadius, -labelRadius, labelRadius * 2, labelRadius * 2);
    ctx.restore();
  } else {
    // Classic analog center label artwork
    ctx.beginPath();
    ctx.arc(0, 0, labelRadius * 0.88, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(20, 17, 14, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, labelRadius * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = secondaryColor;
    ctx.fill();

    // Small rotation marker dot so spin speed is visually unmistakable
    ctx.beginPath();
    ctx.arc(labelRadius * 0.72, 0, Math.max(3, labelRadius * 0.055), 0, Math.PI * 2);
    ctx.fillStyle = '#181411';
    ctx.fill();
  }

  // Center brass spindle
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(6, labelRadius * 0.12), 0, Math.PI * 2);
  ctx.fillStyle = '#d4a359';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, labelRadius * 0.06), 0, Math.PI * 2);
  ctx.fillStyle = '#161311';
  ctx.fill();

  ctx.restore(); // End record rotation

  // 5. Tonearm on top-right
  const pivotX = centerX + recordRadius * 0.92;
  const pivotY = centerY - recordRadius * 0.86;
  const armAngle = isPlaying ? 0.36 + metrics.bass * 0.03 : 0.08;

  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(armAngle);

  // Gimbal base
  ctx.beginPath();
  ctx.arc(0, 0, minDim * 0.038, 0, Math.PI * 2);
  ctx.fillStyle = '#2d2722';
  ctx.fill();
  ctx.strokeStyle = '#c89b54';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tonearm tube
  const armLength = recordRadius * 0.88;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-armLength * 0.28, armLength * 0.72);
  ctx.lineTo(-armLength * 0.42, armLength * 0.86);
  ctx.strokeStyle = '#d6cfc2';
  ctx.lineWidth = Math.max(3, minDim * 0.008);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Headshell cartridge
  ctx.beginPath();
  ctx.roundRect(-armLength * 0.46, armLength * 0.83, minDim * 0.028, minDim * 0.055, 3);
  ctx.fillStyle = '#1f1b18';
  ctx.fill();
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
  ctx.restore();
};

// =========================================================================
// Studio Theme 3: Topographic / Paper Waves
// Layered ink-on-paper elevation contour lines rippling with mid & treble
// =========================================================================
export const drawTopoWaves = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  options: VisualizerOptions,
  timeSec: number
) => {
  const { density, primaryColor, secondaryColor, sensitivity, glowEnabled, barWidth } = options;
  const metrics = getAudioMetrics(frequencyData);

  const layers = Math.max(8, Math.floor(8 + density * 18));
  const pointsPerLine = 64;
  const topMargin = height * 0.16;
  const spanHeight = height * 0.68;

  ctx.save();
  if (glowEnabled) {
    ctx.shadowBlur = 8;
    ctx.shadowColor = hexToRgba(primaryColor, 0.35);
  }

  const isLightBg = getColorLuminance(options.backgroundColor) > 0.5;
  const fillBase = isLightBg ? 'rgba(242, 234, 220, 0.55)' : 'rgba(18, 15, 13, 0.62)';

  for (let layer = 0; layer < layers; layer++) {
    const t = layer / Math.max(1, layers - 1);
    const baseY = topMargin + t * spanHeight;
    const bandRatio = 0.04 + t * 0.58; // Sweep from low-mids to treble across ridges
    const bandCenter = Math.floor(bandRatio * frequencyData.length * 0.65);

    ctx.beginPath();
    ctx.moveTo(0, height);

    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= pointsPerLine; i++) {
      const nx = i / pointsPerLine;
      const x = nx * width;

      // Mirror spectrum around center for natural ridge symmetry
      const sym = 1 - Math.abs(nx * 2 - 1);
      const binOffset = Math.floor(sym * 28);
      const binIdx = Math.min(frequencyData.length - 1, Math.max(0, bandCenter + binOffset));
      const freqVal = (frequencyData[binIdx] || 0) / 255;

      // Smooth organic harmonic ripple combining mid + treble
      const harmonic =
        Math.sin(nx * 7 + timeSec * 1.4 + layer * 0.55) * (6 + metrics.mid * 18) +
        Math.cos(nx * 15 - timeSec * 2.1 + layer * 0.9) * (3 + metrics.treble * 14);

      const elevation = freqVal * (height * 0.11) * sensitivity * (0.35 + sym * 0.65);
      const y = baseY - elevation + harmonic * (0.4 + sym * 0.6);
      pts.push({ x, y });
    }

    ctx.lineTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const xc = (pts[i].x + pts[i + 1].x) / 2;
      const yc = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.lineTo(width, height);
    ctx.closePath();

    ctx.fillStyle = fillBase;
    ctx.fill();

    // Stroke contour line with blend from primary -> secondary
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const xc = (pts[i].x + pts[i + 1].x) / 2;
      const yc = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);

    ctx.strokeStyle =
      layer % 3 === 0
        ? hexToRgba(secondaryColor, 0.55 + t * 0.35)
        : hexToRgba(primaryColor, 0.4 + t * 0.55);
    ctx.lineWidth = Math.max(1.2, barWidth * 0.45);
    ctx.stroke();
  }

  ctx.restore();
};

// =========================================================================
// Studio Theme 4: Bass-Reactive Bloom
// Sub-bass (20Hz-100Hz) driven warm radial bloom, concentric waves & embers
// =========================================================================
export const drawBassBloom = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  particles: Particle[],
  options: VisualizerOptions,
  sampleRate: number
) => {
  const { primaryColor, secondaryColor, sensitivity, glowEnabled, barWidth } = options;
  const metrics = getAudioMetrics(frequencyData, sampleRate);
  const subForce = Math.min(1.4, metrics.subBass * (0.7 + sensitivity * 0.35));

  const centerX = width / 2;
  const centerY = height / 2;
  const minDim = Math.min(width, height);

  ctx.save();

  // Warm ambient sub-bass bloom gradient
  const outerGlowR = minDim * (0.38 + subForce * 0.34);
  const bloom = ctx.createRadialGradient(centerX, centerY, minDim * 0.04, centerX, centerY, outerGlowR);
  bloom.addColorStop(0, hexToRgba(primaryColor, Math.min(0.85, 0.28 + subForce * 0.45)));
  bloom.addColorStop(0.45, hexToRgba(secondaryColor, Math.min(0.6, 0.14 + subForce * 0.28)));
  bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, width, height);

  // Harmonic concentric pressure rings
  const ringCount = 5;
  if (glowEnabled) {
    ctx.shadowBlur = 18 + subForce * 16;
    ctx.shadowColor = primaryColor;
  }

  for (let r = 0; r < ringCount; r++) {
    const ratio = (r + 1) / ringCount;
    const binIdx = Math.min(frequencyData.length - 1, r * 4);
    const localEnergy = (frequencyData[binIdx] || 0) / 255;
    const radius = minDim * (0.1 + ratio * 0.24) + subForce * minDim * 0.065 + localEnergy * 18;

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle =
      r % 2 === 0
        ? hexToRgba(primaryColor, Math.max(0.18, 0.78 - ratio * 0.45))
        : hexToRgba(secondaryColor, Math.max(0.15, 0.65 - ratio * 0.35));
    ctx.lineWidth = Math.max(1.5, barWidth * (1 - ratio * 0.45));
    ctx.stroke();
  }

  // Inner warm sun core
  const coreRadius = minDim * (0.075 + subForce * 0.055);
  const coreGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, coreRadius);
  coreGrad.addColorStop(0, '#fff7e8');
  coreGrad.addColorStop(0.45, primaryColor);
  coreGrad.addColorStop(1, hexToRgba(secondaryColor, 0));

  ctx.beginPath();
  ctx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.fill();

  // Warm floating ember motes pushed by sub-bass
  ctx.shadowBlur = 6;
  const speed = 0.4 + subForce * 4.5;
  particles.forEach((p) => {
    p.x += p.vx * speed;
    p.y += p.vy * speed;
    if (p.x < 0) p.x = width;
    if (p.x > width) p.x = 0;
    if (p.y < 0) p.y = height;
    if (p.y > height) p.y = 0;

    ctx.globalAlpha = p.alpha * (0.25 + subForce * 0.6);
    ctx.fillStyle = p.baseSize > 2.8 ? primaryColor : secondaryColor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.baseSize * (0.85 + subForce * 0.8), 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
};

// =========================================================================
// Classic Theme 5: Studio Spectrum Bars (with Peak Hold Caps)
// =========================================================================
export const drawBars = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  options: VisualizerOptions,
  peaks?: Float32Array
) => {
  const { barWidth, density, primaryColor, secondaryColor, sensitivity, glowEnabled } = options;

  const activeBinsCount = Math.floor(frequencyData.length * 0.45);
  const totalBarsCount = Math.max(16, Math.floor(96 * density));

  const spacing = Math.max(3, Math.round(barWidth * 0.75));
  const actualBarWidth = Math.max(2, barWidth);
  const totalWidth = totalBarsCount * (actualBarWidth + spacing) - spacing;
  const startX = (width - totalWidth) / 2;

  ctx.save();
  if (glowEnabled) {
    ctx.shadowBlur = 10;
    ctx.shadowColor = hexToRgba(primaryColor, 0.7);
  }

  const gradient = ctx.createLinearGradient(0, height * 0.75, 0, height * 0.25);
  gradient.addColorStop(0, primaryColor);
  gradient.addColorStop(1, secondaryColor);
  ctx.fillStyle = gradient;

  for (let i = 0; i < totalBarsCount; i++) {
    const dataIndex = Math.floor((i / totalBarsCount) * activeBinsCount);
    const value = frequencyData[dataIndex] || 0;

    let barHeight = (value / 255) * (height * 0.42) * sensitivity;
    barHeight = Math.max(4, Math.min(height * 0.78, barHeight));

    if (peaks && i < peaks.length) {
      if (barHeight > peaks[i]) {
        peaks[i] = barHeight;
      } else {
        peaks[i] = Math.max(4, peaks[i] - 1.6);
      }
    }

    const x = startX + i * (actualBarWidth + spacing);
    const y = (height - barHeight) / 2;

    ctx.beginPath();
    ctx.roundRect(x, y, actualBarWidth, barHeight, actualBarWidth / 2);
    ctx.fill();

    // Crisp peak-hold LED cap
    if (peaks && i < peaks.length) {
      const peakY = (height - peaks[i]) / 2 - 4;
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(x, peakY, actualBarWidth, 2);
      ctx.fillStyle = gradient;
    }
  }
  ctx.restore();
};

// =========================================================================
// Classic Theme 6: Radial Halo
// =========================================================================
export const drawRadial = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  logoImg: HTMLImageElement | null,
  logoRotation: number,
  logoOpacity: number,
  options: VisualizerOptions
) => {
  const { density, primaryColor, secondaryColor, sensitivity, glowEnabled, barWidth } = options;
  const metrics = getAudioMetrics(frequencyData);

  const centerX = width / 2;
  const centerY = height / 2;
  const minDim = Math.min(width, height);
  const baseRadius = minDim * 0.17 + metrics.bass * 22;

  const activeBinsCount = Math.floor(frequencyData.length * 0.45);
  const totalBarsCount = Math.max(36, Math.floor(160 * density));

  ctx.save();
  if (glowEnabled) {
    ctx.shadowBlur = 14;
    ctx.shadowColor = primaryColor;
  }

  ctx.lineWidth = Math.max(1.5, barWidth);
  ctx.lineCap = 'round';

  for (let i = 0; i < totalBarsCount; i++) {
    const angle = (i / totalBarsCount) * Math.PI * 2;
    const halfCount = totalBarsCount / 2;
    const symmetricIndex = i < halfCount ? i : totalBarsCount - i;
    const dataIndex = Math.floor((symmetricIndex / halfCount) * activeBinsCount);
    const value = frequencyData[dataIndex] || 0;

    const amplitude = Math.max(3, (value / 255) * (minDim * 0.19) * sensitivity);
    const x1 = centerX + Math.cos(angle) * baseRadius;
    const y1 = centerY + Math.sin(angle) * baseRadius;
    const x2 = centerX + Math.cos(angle) * (baseRadius + amplitude);
    const y2 = centerY + Math.sin(angle) * (baseRadius + amplitude);

    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, primaryColor);
    gradient.addColorStop(1, secondaryColor);

    ctx.strokeStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.shadowBlur = 0;

  if (logoImg) {
    ctx.save();
    const logoRadius = baseRadius - 5;
    ctx.beginPath();
    ctx.arc(centerX, centerY, logoRadius + 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 248, 235, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, logoRadius, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = logoOpacity;
    ctx.translate(centerX, centerY);
    ctx.rotate(logoRotation);
    ctx.drawImage(logoImg, -logoRadius, -logoRadius, logoRadius * 2, logoRadius * 2);
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.arc(centerX, centerY, baseRadius - 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(18, 15, 13, 0.85)';
    ctx.fill();
    ctx.strokeStyle = hexToRgba(primaryColor, 0.35);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
};

// =========================================================================
// Classic Theme 7: Mirrored Horizon
// =========================================================================
export const drawMirroredBars = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  options: VisualizerOptions
) => {
  const { barWidth, density, primaryColor, secondaryColor, sensitivity, glowEnabled } = options;

  const activeBinsCount = Math.floor(frequencyData.length * 0.45);
  const totalBarsCount = Math.max(16, Math.floor(96 * density));

  const spacing = Math.max(2, Math.round(barWidth * 0.65));
  const actualBarWidth = Math.max(2, barWidth);
  const totalWidth = totalBarsCount * (actualBarWidth + spacing) - spacing;
  const startX = (width - totalWidth) / 2;
  const centerY = height / 2;

  for (let i = 0; i < totalBarsCount; i++) {
    const dataIndex = Math.floor((i / totalBarsCount) * activeBinsCount);
    const value = frequencyData[dataIndex] || 0;

    let barHeight = (value / 255) * (height * 0.34) * sensitivity;
    barHeight = Math.max(2, Math.min(height * 0.44, barHeight));
    const x = startX + i * (actualBarWidth + spacing);

    const topGradient = ctx.createLinearGradient(x, centerY, x, centerY - barHeight);
    topGradient.addColorStop(0, primaryColor);
    topGradient.addColorStop(1, secondaryColor);

    ctx.save();
    if (glowEnabled) {
      ctx.shadowBlur = 10;
      ctx.shadowColor = hexToRgba(primaryColor, 0.65);
    }
    ctx.fillStyle = topGradient;
    ctx.beginPath();
    ctx.roundRect(x, centerY - barHeight, actualBarWidth, barHeight, [actualBarWidth / 2, actualBarWidth / 2, 0, 0]);
    ctx.fill();
    ctx.restore();

    const bottomGradient = ctx.createLinearGradient(x, centerY, x, centerY + barHeight);
    bottomGradient.addColorStop(0, primaryColor);
    bottomGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = bottomGradient;
    ctx.beginPath();
    ctx.roundRect(x, centerY, actualBarWidth, barHeight, [0, 0, actualBarWidth / 2, actualBarWidth / 2]);
    ctx.fill();
    ctx.restore();
  }
};

// =========================================================================
// Classic Theme 8: Ember Particles
// =========================================================================
export const drawParticles = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  particles: Particle[],
  options: VisualizerOptions
) => {
  const { primaryColor, secondaryColor, sensitivity, glowEnabled } = options;
  const metrics = getAudioMetrics(frequencyData);

  const centerX = width / 2;
  const centerY = height / 2;
  const pulseFactor = 1 + metrics.bass * 1.4 * sensitivity;
  const particleSpeed = 0.5 + metrics.volume * 4.5 * sensitivity;

  particles.forEach((p) => {
    p.x += p.vx * particleSpeed;
    p.y += p.vy * particleSpeed;

    if (p.x < 0) p.x = width;
    else if (p.x > width) p.x = 0;
    if (p.y < 0) p.y = height;
    else if (p.y > height) p.y = 0;

    const size = p.baseSize * pulseFactor;
    const distToCenter = Math.hypot(p.x - centerX, p.y - centerY);
    const maxDist = Math.hypot(centerX, centerY);
    const ratio = Math.min(1, distToCenter / (maxDist || 1));

    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
    ctx.globalAlpha = p.alpha * (0.3 + metrics.volume * 0.7);
    ctx.fillStyle = ratio > 0.5 ? secondaryColor : primaryColor;
    if (glowEnabled) {
      ctx.shadowBlur = 8;
      ctx.shadowColor = primaryColor;
    }
    ctx.fill();
    ctx.restore();
  });
};

export const initParticleField = (count: number, width: number, height: number): Particle[] => {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.2 + Math.random() * 0.8;
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      baseSize: 1.2 + Math.random() * 3.8,
      size: 0,
      color: '#fff',
      alpha: 0.2 + Math.random() * 0.65,
    });
  }
  return particles;
};

// =========================================================================
// Track Info & Cover Art Overlay (Baked into canvas & exported videos)
// =========================================================================
export const drawTrackOverlay = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  overlay: TrackOverlaySettings,
  coverImage: HTMLImageElement | null,
  options: VisualizerOptions
) => {
  if (!overlay.showOverlay) return;
  const hasTitle = overlay.title.trim().length > 0;
  const hasArtist = overlay.artist.trim().length > 0;
  const hasCover = Boolean(coverImage && overlay.showCoverInCard);
  if (!hasTitle && !hasArtist && !hasCover) return;

  const minDim = Math.min(width, height);
  const pad = Math.round(minDim * 0.022);
  const artSize = hasCover ? Math.round(Math.max(48, Math.min(84, minDim * 0.1))) : 0;
  const titleSize = Math.round(Math.max(18, Math.min(34, minDim * 0.036)));
  const artistSize = Math.round(Math.max(11, Math.min(18, minDim * 0.019)));

  ctx.save();

  ctx.font = `600 ${titleSize}px "Fraunces", Georgia, serif`;
  const titleW = hasTitle ? ctx.measureText(overlay.title.trim()).width : 0;
  ctx.font = `500 ${artistSize}px "JetBrains Mono", monospace`;
  const artistW = hasArtist ? ctx.measureText(overlay.artist.trim().toUpperCase()).width : 0;

  const textWidth = Math.max(titleW, artistW);
  const gap = hasCover && (hasTitle || hasArtist) ? Math.round(pad * 0.85) : 0;
  const boxW = Math.min(width * 0.88, pad * 2 + artSize + gap + textWidth + 6);
  const boxH = Math.max(artSize + pad * 1.4, (hasTitle ? titleSize * 1.2 : 0) + (hasArtist ? artistSize * 1.4 : 0) + pad * 1.5);

  const isLightBg = getColorLuminance(options.backgroundColor) > 0.5;
  const cardBg = isLightBg ? 'rgba(248, 243, 234, 0.82)' : 'rgba(20, 17, 14, 0.78)';
  const cardBorder = isLightBg ? 'rgba(28, 24, 20, 0.18)' : 'rgba(243, 237, 226, 0.16)';
  const titleColor = isLightBg ? '#1a1613' : '#f5efe4';
  const artistColor = isLightBg ? '#5c5246' : '#c9beae';

  // Position anchored around normalized (x, y) clamped cleanly inside canvas
  let x = overlay.x * width;
  let y = overlay.y * height;

  if (overlay.positionPreset === 'bottom-center' || overlay.positionPreset === 'center') {
    x -= boxW / 2;
  }
  y -= boxH / 2;

  x = Math.max(16, Math.min(width - boxW - 16, x));
  y = Math.max(16, Math.min(height - boxH - 16, y));

  ctx.shadowBlur = 18;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.fillStyle = cardBg;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 12);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  let contentX = x + pad;

  if (hasCover && coverImage) {
    const artY = y + (boxH - artSize) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(contentX, artY, artSize, artSize, 8);
    ctx.clip();
    ctx.drawImage(coverImage, contentX, artY, artSize, artSize);
    ctx.restore();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(contentX, artY, artSize, artSize, 8);
    ctx.stroke();
    contentX += artSize + gap;
  }

  const maxTextW = x + boxW - contentX - pad;
  const textCenterY = y + boxH / 2;

  if (hasTitle && hasArtist) {
    ctx.fillStyle = titleColor;
    ctx.font = `600 ${titleSize}px "Fraunces", Georgia, serif`;
    ctx.textBaseline = 'bottom';
    ctx.fillText(overlay.title.trim(), contentX, textCenterY + 2, maxTextW);

    ctx.fillStyle = artistColor;
    ctx.font = `500 ${artistSize}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';
    ctx.fillText(overlay.artist.trim().toUpperCase(), contentX, textCenterY + 6, maxTextW);
  } else if (hasTitle) {
    ctx.fillStyle = titleColor;
    ctx.font = `600 ${titleSize}px "Fraunces", Georgia, serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(overlay.title.trim(), contentX, textCenterY, maxTextW);
  } else if (hasArtist) {
    ctx.fillStyle = artistColor;
    ctx.font = `500 ${artistSize}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillText(overlay.artist.trim().toUpperCase(), contentX, textCenterY, maxTextW);
  }

  ctx.restore();
};

// =========================================================================
// Free Togglable Studio Watermark
// =========================================================================
export const drawWatermark = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  siteName: string,
  backgroundColor: string
) => {
  const isLightBg = getColorLuminance(backgroundColor) > 0.5;
  const text = `MADE WITH ${siteName.toUpperCase()}`;
  const fontSize = Math.max(10, Math.round(Math.min(width, height) * 0.0145));

  ctx.save();
  ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';

  const metrics = ctx.measureText(text);
  const padX = 10;
  const padY = 6;
  const margin = 16;
  const boxW = metrics.width + padX * 2;
  const boxH = fontSize + padY * 2;

  ctx.fillStyle = isLightBg ? 'rgba(248, 243, 234, 0.72)' : 'rgba(18, 15, 13, 0.65)';
  ctx.beginPath();
  ctx.roundRect(width - margin - boxW, height - margin - boxH, boxW, boxH, 6);
  ctx.fill();

  ctx.strokeStyle = isLightBg ? 'rgba(28, 24, 20, 0.14)' : 'rgba(243, 237, 226, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = isLightBg ? 'rgba(28, 24, 20, 0.75)' : 'rgba(243, 237, 226, 0.72)';
  ctx.fillText(text, width - margin - padX, height - margin - padY);
  ctx.restore();
};
