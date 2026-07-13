export interface VisualizerOptions {
  style: 'bars' | 'radial' | 'waveform' | 'particles' | 'jelly' | 'mirrored-bars';
  barWidth: number;
  density: number; // 0.1 to 1.0 (controls number of items)
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  sensitivity: number; // 1 to 5
  glowEnabled: boolean;
}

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

// Helper to extract average frequency value in a range
export const getAverageFrequency = (
  data: Uint8Array,
  start: number,
  end: number
): number => {
  if (data.length === 0) return 0;
  let sum = 0;
  const limit = Math.min(end, data.length);
  for (let i = start; i < limit; i++) {
    sum += data[i];
  }
  return sum / (limit - start || 1);
};

// Calculate normalized audio metrics (0 to 1)
export const getAudioMetrics = (frequencyData: Uint8Array) => {
  const len = frequencyData.length;
  // Bass: ~20Hz to 250Hz (bins 0 to 12 for 256 size)
  const bass = getAverageFrequency(frequencyData, 0, Math.round(len * 0.08)) / 255;
  // Mids: ~250Hz to 2000Hz (bins 13 to 80)
  const mid = getAverageFrequency(frequencyData, Math.round(len * 0.08), Math.round(len * 0.4)) / 255;
  // Treble: ~2000Hz to 20000Hz (bins 81 to end)
  const treble = getAverageFrequency(frequencyData, Math.round(len * 0.4), len) / 255;
  // Overall average
  const volume = getAverageFrequency(frequencyData, 0, len) / 255;

  return { bass, mid, treble, volume };
};

// Draw Background
export const drawBackground = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgColor: string,
  bgImage: HTMLImageElement | null,
  bgOpacity: number,
  bgBlur: number
) => {
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  if (bgImage) {
    ctx.globalAlpha = bgOpacity;
    if (bgBlur > 0) {
      ctx.filter = `blur(${bgBlur}px)`;
    }
    
    // Cover scale drawing
    const imgRatio = bgImage.width / bgImage.height;
    const canvasRatio = width / height;
    let drawWidth = width;
    let drawHeight = height;
    let offsetX = 0;
    let offsetY = 0;

    if (canvasRatio > imgRatio) {
      drawHeight = width / imgRatio;
      offsetY = (height - drawHeight) / 2;
    } else {
      drawWidth = height * imgRatio;
      offsetX = (width - drawWidth) / 2;
    }

    ctx.drawImage(bgImage, offsetX, offsetY, drawWidth, drawHeight);
  }
  ctx.restore();
};

// Style 1: Traditional Bars (Centered/Mirrored vertically or rising from bottom)
export const drawBars = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  options: VisualizerOptions
) => {
  const { barWidth, density, primaryColor, secondaryColor, sensitivity, glowEnabled } = options;

  // We limit the bins to 70% to avoid displaying flat, uninteresting high frequencies
  const activeBinsCount = Math.floor(frequencyData.length * 0.7);
  // Calculate how many bars we should draw based on density
  const totalBarsCount = Math.max(12, Math.floor(activeBinsCount * density));
  
  const spacing = 4;
  const actualBarWidth = Math.max(2, barWidth);
  const totalWidth = totalBarsCount * (actualBarWidth + spacing) - spacing;
  const startX = (width - totalWidth) / 2;
  
  // Set glow if enabled
  if (glowEnabled) {
    ctx.shadowBlur = 12;
    ctx.shadowColor = primaryColor;
  } else {
    ctx.shadowBlur = 0;
  }

  // Create gradient
  const gradient = ctx.createLinearGradient(0, height, 0, height / 2);
  gradient.addColorStop(0, primaryColor);
  gradient.addColorStop(1, secondaryColor);
  ctx.fillStyle = gradient;

  for (let i = 0; i < totalBarsCount; i++) {
    // Map index to frequency array
    const dataIndex = Math.floor((i / totalBarsCount) * activeBinsCount);
    const value = frequencyData[dataIndex] || 0;
    
    // Scale height by sensitivity
    let barHeight = (value / 255) * (height * 0.4) * sensitivity;
    barHeight = Math.max(4, barHeight); // Min height of 4px

    const x = startX + i * (actualBarWidth + spacing);
    
    // Centered vertical mirror bars look premium
    const y = (height - barHeight) / 2;

    // Draw rounded capsule
    ctx.beginPath();
    ctx.roundRect(x, y, actualBarWidth, barHeight, actualBarWidth / 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0; // Reset
};

// Style 2: Circular / Radial Wave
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
  
  // Base circle radius pulses with the bass!
  const baseRadius = Math.min(width, height) * 0.15 + (metrics.bass * 25);
  
  const activeBinsCount = Math.floor(frequencyData.length * 0.75);
  const totalBarsCount = Math.max(30, Math.floor(180 * density));
  
  // Glow
  if (glowEnabled) {
    ctx.shadowBlur = 15;
    ctx.shadowColor = primaryColor;
  }

  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = Math.max(1.5, barWidth);
  ctx.lineCap = 'round';

  for (let i = 0; i < totalBarsCount; i++) {
    const angle = (i / totalBarsCount) * Math.PI * 2;
    
    // Map to frequency data (symmetric layout - mirror frequencies on left and right)
    const halfCount = totalBarsCount / 2;
    const symmetricIndex = i < halfCount ? i : totalBarsCount - i;
    const dataIndex = Math.floor((symmetricIndex / halfCount) * activeBinsCount);
    const value = frequencyData[dataIndex] || 0;

    const amplitude = (value / 255) * (Math.min(width, height) * 0.18) * sensitivity;
    const finalAmplitude = Math.max(2, amplitude);

    // Inner point (on circle circumference)
    const x1 = centerX + Math.cos(angle) * baseRadius;
    const y1 = centerY + Math.sin(angle) * baseRadius;

    // Outer point
    const x2 = centerX + Math.cos(angle) * (baseRadius + finalAmplitude);
    const y2 = centerY + Math.sin(angle) * (baseRadius + finalAmplitude);

    // Dynamic gradient along each spoke
    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, primaryColor);
    gradient.addColorStop(1, secondaryColor);

    ctx.strokeStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.shadowBlur = 0; // reset shadow for logo drawing

  // Draw Center Logo / Album Art
  if (logoImg) {
    ctx.save();
    
    // Define logo boundary
    const logoRadius = baseRadius - 5;
    
    // Draw outer frame for logo
    ctx.beginPath();
    ctx.arc(centerX, centerY, logoRadius + 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Clip logo as a circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, logoRadius, 0, Math.PI * 2);
    ctx.clip();

    ctx.globalAlpha = logoOpacity;

    // Apply rotation
    ctx.translate(centerX, centerY);
    ctx.rotate(logoRotation);
    
    // Draw logo centered
    ctx.drawImage(
      logoImg,
      -logoRadius,
      -logoRadius,
      logoRadius * 2,
      logoRadius * 2
    );
    
    ctx.restore();
  } else {
    // Default inside circle overlay if no logo
    ctx.beginPath();
    ctx.arc(centerX, centerY, baseRadius - 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 10, 15, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
};

// Style 3: Waveform Line (Oscilloscope)
export const drawWaveform = (
  ctx: CanvasRenderingContext2D,
  timeData: Uint8Array,
  width: number,
  height: number,
  options: VisualizerOptions
) => {
  const { primaryColor, secondaryColor, glowEnabled, barWidth } = options;

  const sliceWidth = width / timeData.length;
  const centerY = height / 2;

  ctx.save();
  
  // Create gradient for fill under waveform
  const fillGradient = ctx.createLinearGradient(0, centerY - 150, 0, centerY + 150);
  fillGradient.addColorStop(0, 'rgba(168, 85, 247, 0.08)');
  fillGradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.03)');
  fillGradient.addColorStop(1, 'rgba(168, 85, 247, 0.08)');

  // Draw fill
  ctx.beginPath();
  ctx.moveTo(0, centerY);
  for (let i = 0; i < timeData.length; i++) {
    const v = timeData[i] / 128.0; // range is 0 to 2, centered at 1
    const y = v * centerY;
    const x = i * sliceWidth;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, centerY);
  ctx.closePath();
  ctx.fillStyle = fillGradient;
  ctx.fill();

  // Glow
  if (glowEnabled) {
    ctx.shadowBlur = 12;
    ctx.shadowColor = primaryColor;
  }

  // Draw Line
  const strokeGradient = ctx.createLinearGradient(0, 0, width, 0);
  strokeGradient.addColorStop(0, primaryColor);
  strokeGradient.addColorStop(0.5, secondaryColor);
  strokeGradient.addColorStop(1, primaryColor);

  ctx.strokeStyle = strokeGradient;
  ctx.lineWidth = Math.max(2, barWidth);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  for (let i = 0; i < timeData.length; i++) {
    const v = timeData[i] / 128.0;
    const y = v * centerY;
    const x = i * sliceWidth;

    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();

  ctx.restore();
};

// Style 4: Particle Field
export const drawParticles = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  particles: Particle[],
  options: VisualizerOptions
) => {
  const { primaryColor, secondaryColor, sensitivity } = options;
  const metrics = getAudioMetrics(frequencyData);

  // Background is already cleared by standard process
  const centerX = width / 2;
  const centerY = height / 2;

  // Pulse particles based on bass energy
  const pulseFactor = 1 + (metrics.bass * 1.5 * sensitivity);
  const particleSpeed = 0.5 + (metrics.volume * 5 * sensitivity);

  particles.forEach(p => {
    // Update particle position: move outwards from center, or just float
    p.x += p.vx * particleSpeed;
    p.y += p.vy * particleSpeed;

    // Wrap around canvas screen borders
    if (p.x < 0) {
      p.x = width;
    } else if (p.x > width) {
      p.x = 0;
    }

    if (p.y < 0) {
      p.y = height;
    } else if (p.y > height) {
      p.y = 0;
    }

    // Dynamic size scaling with beat
    const size = p.baseSize * pulseFactor;

    // Draw particle
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, size, 0, Math.PI * 2);

    // Apply color based on distance or index
    const distToCenter = Math.hypot(p.x - centerX, p.y - centerY);
    const maxDist = Math.hypot(centerX, centerY);
    const ratio = Math.min(1, distToCenter / maxDist);

    // Mix primary & secondary colors based on distance ratio
    ctx.globalAlpha = p.alpha * (0.3 + metrics.volume * 0.7);
    ctx.fillStyle = ratio > 0.5 ? secondaryColor : primaryColor;
    
    // Subtly add shadow/glow to particles
    ctx.shadowBlur = 4;
    ctx.shadowColor = primaryColor;
    
    ctx.fill();
    ctx.restore();
  });
};

// Factory to initialize particles
export const initParticleField = (count: number, width: number, height: number): Particle[] => {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    // Radiate outwards from center coordinates
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.2 + Math.random() * 0.8;
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      baseSize: 1 + Math.random() * 4,
      size: 0,
      color: '#fff',
      alpha: 0.15 + Math.random() * 0.7
    });
  }
  return particles;
};

// Style 5: Liquid Jelly Blob (Morphing Organic Shape)
export const drawJelly = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  options: VisualizerOptions
) => {
  const { primaryColor, secondaryColor, sensitivity, glowEnabled, barWidth } = options;
  const metrics = getAudioMetrics(frequencyData);

  const centerX = width / 2;
  const centerY = height / 2;
  
  // Base circle radius pulses with the bass
  const baseRadius = Math.min(width, height) * 0.14 + (metrics.bass * 20);
  
  const activeBinsCount = Math.floor(frequencyData.length * 0.6);
  const numPoints = 80;
  
  ctx.save();
  if (glowEnabled) {
    ctx.shadowBlur = 20;
    ctx.shadowColor = primaryColor;
  }

  // Generate smooth vertices for jelly blob
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= numPoints; i++) {
    const angle = (i / numPoints) * Math.PI * 2;
    
    // Symmetrical layout
    const halfPoints = numPoints / 2;
    const symmetricIndex = i <= halfPoints ? i : numPoints - i;
    const dataIndex = Math.floor((symmetricIndex / halfPoints) * activeBinsCount);
    const value = frequencyData[dataIndex] || 0;

    const radialOffset = (value / 255) * (Math.min(width, height) * 0.16) * sensitivity;
    const radius = baseRadius + radialOffset;

    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    points.push({ x, y });
  }

  // Draw smooth closed shape using quadratic curves
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  
  for (let i = 0; i < points.length - 1; i++) {
    const xc = (points[i].x + points[i + 1].x) / 2;
    const yc = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
  }
  ctx.quadraticCurveTo(points[points.length - 1].x, points[points.length - 1].y, points[0].x, points[0].y);
  ctx.closePath();

  // Create gradient
  const gradient = ctx.createRadialGradient(centerX, centerY, baseRadius / 3, centerX, centerY, baseRadius * 1.4);
  gradient.addColorStop(0, secondaryColor);
  gradient.addColorStop(0.6, primaryColor);
  gradient.addColorStop(1, 'rgba(10, 10, 16, 0.4)');

  ctx.fillStyle = gradient;
  ctx.fill();

  // Stroke border
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, barWidth / 2);
  ctx.stroke();

  ctx.restore();
};

// Style 6: Mirrored Retro Bars (Cityscape on the lake)
export const drawMirroredBars = (
  ctx: CanvasRenderingContext2D,
  frequencyData: Uint8Array,
  width: number,
  height: number,
  options: VisualizerOptions
) => {
  const { barWidth, density, primaryColor, secondaryColor, sensitivity, glowEnabled } = options;

  const activeBinsCount = Math.floor(frequencyData.length * 0.7);
  const totalBarsCount = Math.max(15, Math.floor(activeBinsCount * density));
  
  const spacing = 3;
  const actualBarWidth = Math.max(2, barWidth);
  const totalWidth = totalBarsCount * (actualBarWidth + spacing) - spacing;
  const startX = (width - totalWidth) / 2;
  const centerY = height / 2;

  // Draw mirrored bars
  for (let i = 0; i < totalBarsCount; i++) {
    const dataIndex = Math.floor((i / totalBarsCount) * activeBinsCount);
    const value = frequencyData[dataIndex] || 0;
    
    let barHeight = (value / 255) * (height * 0.35) * sensitivity;
    barHeight = Math.max(2, barHeight);

    const x = startX + i * (actualBarWidth + spacing);

    // Gradient for top bars
    const topGradient = ctx.createLinearGradient(x, centerY, x, centerY - barHeight);
    topGradient.addColorStop(0, primaryColor);
    topGradient.addColorStop(1, secondaryColor);

    // Draw top bars with glow
    ctx.save();
    if (glowEnabled) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = primaryColor;
    }
    ctx.fillStyle = topGradient;
    ctx.beginPath();
    ctx.roundRect(x, centerY - barHeight, actualBarWidth, barHeight, [actualBarWidth / 2, actualBarWidth / 2, 0, 0]);
    ctx.fill();
    ctx.restore();

    // Draw bottom mirrored bars (reflection)
    const bottomGradient = ctx.createLinearGradient(x, centerY, x, centerY + barHeight);
    bottomGradient.addColorStop(0, primaryColor);
    bottomGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.save();
    ctx.globalAlpha = 0.35; // Faded reflection
    ctx.fillStyle = bottomGradient;
    ctx.beginPath();
    ctx.roundRect(x, centerY, actualBarWidth, barHeight, [0, 0, actualBarWidth / 2, actualBarWidth / 2]);
    ctx.fill();
    ctx.restore();
  }
};

