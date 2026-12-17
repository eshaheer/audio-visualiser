import React, { useRef, useEffect, useState } from 'react';
import {
  initParticleField,
  drawBackground,
  drawCrtOscilloscope,
  drawVinylDeck,
  drawTopoWaves,
  drawBassBloom,
  drawBars,
  drawRadial,
  drawMirroredBars,
  drawParticles,
  drawTrackOverlay,
  drawWatermark,
  getAudioMetrics,
} from '../utils/visualizerDrawers';
import type { Particle } from '../utils/visualizerDrawers';
import { ASPECT_RATIOS } from '../utils/presets';
import type { AspectRatioId, TrackOverlaySettings, VisualizerOptions } from '../utils/presets';
import { SITE_CONFIG } from '../config/links';
import { Move, Upload } from 'lucide-react';

interface VisualizerCanvasProps {
  analyser: AnalyserNode | null;
  audioContext: AudioContext | null;
  isPlaying: boolean;
  options: VisualizerOptions;
  aspectRatio: AspectRatioId;
  backgroundImageFile: File | null;
  bgOpacity: number;
  bgBlur: number;
  coverImageFile: File | null;
  coverOpacity: number;
  trackOverlay: TrackOverlaySettings;
  onUpdateOverlayPosition: (x: number, y: number) => void;
  showWatermark: boolean;
  isRecording: boolean;
  onRecordingStop: () => void;
  onRecordingProgress: (elapsedSeconds: number) => void;
  recorderDestination: MediaStreamAudioDestinationNode | null;
  onDropAudioFile: (file: File) => void;
  onDropCoverImage: (file: File) => void;
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({
  analyser,
  audioContext,
  isPlaying,
  options,
  aspectRatio,
  backgroundImageFile,
  bgOpacity,
  bgBlur,
  coverImageFile,
  coverOpacity,
  trackOverlay,
  onUpdateOverlayPosition,
  showWatermark,
  isRecording,
  onRecordingStop,
  onRecordingProgress,
  recorderDestination,
  onDropAudioFile,
  onDropCoverImage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const peaksRef = useRef<Float32Array>(new Float32Array(128));

  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [coverImage, setCoverImage] = useState<HTMLImageElement | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [isDraggingOverlay, setIsDraggingOverlay] = useState<boolean>(false);
  const [overlayLiveNotice, setOverlayLiveNotice] = useState<string>('');

  const vinylRotationRef = useRef<number>(0);
  const bassZoomRef = useRef<number>(1);
  const dragPointerIdRef = useRef<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);
  const recordingTimerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const ratioSpec = ASPECT_RATIOS[aspectRatio];

  // Load background artwork image
  useEffect(() => {
    if (!backgroundImageFile) {
      setBgImage(null);
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(backgroundImageFile);
    img.src = url;
    img.onload = () => setBgImage(img);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [backgroundImageFile]);

  // Load cover art / center label image
  useEffect(() => {
    if (!coverImageFile) {
      setCoverImage(null);
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(coverImageFile);
    img.src = url;
    img.onload = () => setCoverImage(img);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [coverImageFile]);

  // Re-seed particle field when aspect ratio or density changes
  useEffect(() => {
    const count = Math.max(16, Math.floor(140 * options.density));
    particlesRef.current = initParticleField(count, ratioSpec.width, ratioSpec.height);
  }, [options.density, options.style, ratioSpec.width, ratioSpec.height]);

  // Core Canvas Render Loop (renders at exact export resolution for aspectRatio)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser ? analyser.frequencyBinCount : 1024;
    const frequencyData = new Uint8Array(bufferLength);
    const timeData = new Uint8Array(bufferLength);
    const sampleRate = audioContext?.sampleRate ?? 44100;

    const render = () => {
      const w = ratioSpec.width;
      const h = ratioSpec.height;
      const nowSec = performance.now() * 0.001;

      let bass = 0;
      let subBass = 0;
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(frequencyData);
        analyser.getByteTimeDomainData(timeData);
        const metrics = getAudioMetrics(frequencyData, sampleRate);
        bass = metrics.bass;
        subBass = metrics.subBass;
      } else {
        // Gentle idle studio hum so the CRT/waves breathe subtly while paused
        for (let i = 0; i < bufferLength; i++) {
          frequencyData[i] = Math.max(0, Math.sin(i * 0.06 + nowSec * 1.8) * 18 + 10);
          timeData[i] = 128 + Math.sin(i * 0.08 + nowSec * 2.2) * 12;
        }
      }

      // Smooth sub-bass camera pulse for Bass-Reactive Bloom
      const targetZoom =
        options.style === 'bass-bloom' ? 1 + subBass * 0.07 * (options.sensitivity * 0.45) : 1;
      bassZoomRef.current += (targetZoom - bassZoomRef.current) * 0.18;

      // 1. Background fill + artwork
      drawBackground(
        ctx,
        w,
        h,
        options.backgroundColor,
        bgImage,
        bgOpacity,
        bgBlur,
        bassZoomRef.current
      );

      // 2. Spin vinyl / radial platter in sync with bass energy
      if (isPlaying && (options.style === 'vinyl-deck' || options.style === 'radial')) {
        vinylRotationRef.current += 0.011 + bass * 0.032;
      }

      // 3. Draw active studio visualizer theme
      switch (options.style) {
        case 'crt-scope':
          drawCrtOscilloscope(ctx, timeData, frequencyData, w, h, options);
          break;
        case 'vinyl-deck':
          drawVinylDeck(
            ctx,
            frequencyData,
            w,
            h,
            coverImage,
            vinylRotationRef.current,
            coverOpacity,
            options,
            isPlaying
          );
          break;
        case 'topo-waves':
          drawTopoWaves(ctx, frequencyData, w, h, options, nowSec);
          break;
        case 'bass-bloom':
          drawBassBloom(ctx, frequencyData, w, h, particlesRef.current, options, sampleRate);
          break;
        case 'bars':
          drawBars(ctx, frequencyData, w, h, options, peaksRef.current);
          break;
        case 'radial':
          drawRadial(
            ctx,
            frequencyData,
            w,
            h,
            coverImage,
            vinylRotationRef.current,
            coverOpacity,
            options
          );
          break;
        case 'mirrored-bars':
          drawMirroredBars(ctx, frequencyData, w, h, options);
          break;
        case 'particles':
          drawParticles(ctx, frequencyData, w, h, particlesRef.current, options);
          break;
      }

      // 4. Track Info & Cover Art Card Overlay
      drawTrackOverlay(ctx, w, h, trackOverlay, coverImage, options);

      // 5. Free Togglable Corner Watermark
      if (showWatermark) {
        drawWatermark(ctx, w, h, SITE_CONFIG.siteName, options.backgroundColor);
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [
    analyser,
    audioContext,
    isPlaying,
    options,
    ratioSpec.width,
    ratioSpec.height,
    bgImage,
    bgOpacity,
    bgBlur,
    coverImage,
    coverOpacity,
    trackOverlay,
    showWatermark,
  ]);

  // Video Export (MediaRecorder) Setup
  useEffect(() => {
    if (isRecording) {
      startRecording();
    } else {
      stopRecording();
    }
    return () => {
      if (recordingTimerIntervalRef.current) {
        clearInterval(recordingTimerIntervalRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording]);

  const getSupportedMimeType = () => {
    const types = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4;codecs=h264,aac',
      'video/mp4',
    ];
    for (const type of types) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  };

  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    recordedChunksRef.current = [];
    recordingStartTimeRef.current = Date.now();

    const canvasStream = canvas.captureStream(30);
    const tracks = [...canvasStream.getVideoTracks()];

    if (recorderDestination && recorderDestination.stream.getAudioTracks().length > 0) {
      tracks.push(recorderDestination.stream.getAudioTracks()[0]);
    }

    const combinedStream = new MediaStream(tracks);
    const mimeType = getSupportedMimeType();

    try {
      const recorder = new MediaRecorder(combinedStream, {
        mimeType: mimeType || undefined,
        videoBitsPerSecond: 8000000,
      });

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blobMime = mimeType || 'video/webm';
        const blob = new Blob(recordedChunksRef.current, { type: blobMime });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        const fileExt = blobMime.includes('mp4') ? 'mp4' : 'webm';
        const ratioSlug = aspectRatio.replace(':', 'x');
        a.download = `warmtone-${ratioSlug}-${Date.now()}.${fileExt}`;
        document.body.appendChild(a);
        a.click();

        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 150);

        onRecordingStop();
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);

      if (recordingTimerIntervalRef.current) {
        clearInterval(recordingTimerIntervalRef.current);
      }
      recordingTimerIntervalRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
        onRecordingProgress(elapsed);
      }, 1000);
    } catch (err) {
      console.error('Failed to start MediaRecorder:', err);
      onRecordingStop();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerIntervalRef.current) {
      clearInterval(recordingTimerIntervalRef.current);
      recordingTimerIntervalRef.current = null;
    }
  };

  // Drag & Drop Audio or Cover Art directly onto the canvas
  const handleFileDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleFileDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      onDropCoverImage(file);
    } else if (file.type.startsWith('audio/') || /\.(mp3|wav|m4a|flac|ogg|aac)$/i.test(file.name)) {
      onDropAudioFile(file);
    }
  };

  // Unified Pointer + Touch + Keyboard handle to move Track Info / Cover Art overlay
  const updatePositionFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = Math.max(0.05, Math.min(0.95, (clientX - rect.left) / rect.width));
    const ny = Math.max(0.08, Math.min(0.92, (clientY - rect.top) / rect.height));
    onUpdateOverlayPosition(nx, ny);
  };

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    dragPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingOverlay(true);
    updatePositionFromPointer(e.clientX, e.clientY);
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragPointerIdRef.current !== e.pointerId) return;
    updatePositionFromPointer(e.clientX, e.clientY);
  };

  const handleOverlayPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragPointerIdRef.current === e.pointerId) {
      dragPointerIdRef.current = null;
      setIsDraggingOverlay(false);
      setOverlayLiveNotice('Track overlay position updated');
    }
  };

  const handleOverlayKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = 0.03;
    let nx = trackOverlay.x;
    let ny = trackOverlay.y;
    let moved = false;

    if (e.key === 'ArrowLeft') {
      nx = Math.max(0.05, nx - step);
      moved = true;
    } else if (e.key === 'ArrowRight') {
      nx = Math.min(0.95, nx + step);
      moved = true;
    } else if (e.key === 'ArrowUp') {
      ny = Math.max(0.08, ny - step);
      moved = true;
    } else if (e.key === 'ArrowDown') {
      ny = Math.min(0.92, ny + step);
      moved = true;
    }

    if (moved) {
      e.preventDefault();
      onUpdateOverlayPosition(nx, ny);
      setOverlayLiveNotice('Track overlay moved');
    }
  };

  const hasVisibleOverlay =
    trackOverlay.showOverlay &&
    (trackOverlay.title.trim().length > 0 ||
      trackOverlay.artist.trim().length > 0 ||
      (Boolean(coverImage) && trackOverlay.showCoverInCard));

  const isPortraitRatio = aspectRatio === '9:16' || aspectRatio === '4:5';

  return (
    <div
      onDragOver={handleFileDragOver}
      onDragLeave={handleFileDragLeave}
      onDrop={handleFileDrop}
      className="w-full h-full flex items-center justify-center p-2 sm:p-4 relative"
    >
      {/* Monitor Frame sized to exact aspect ratio without overflowing */}
      <div
        className="relative rounded-xl overflow-hidden border border-[#f3ede2]/15 bg-[#0e0c0a] shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-all duration-200 flex items-center justify-center"
        style={{
          aspectRatio: `${ratioSpec.width} / ${ratioSpec.height}`,
          maxWidth: '100%',
          maxHeight: '100%',
          width: isPortraitRatio ? 'auto' : '100%',
          height: isPortraitRatio ? '100%' : 'auto',
        }}
      >
        <canvas
          ref={canvasRef}
          width={ratioSpec.width}
          height={ratioSpec.height}
          className="block w-full h-full"
        />

        {/* Subtle analog monitor inner frame */}
        <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/10" />

        {/* Dedicated Draggable Handle for Track Info / Cover Art Overlay (when active & not recording) */}
        {hasVisibleOverlay && !isRecording && (
          <button
            type="button"
            onPointerDown={handleOverlayPointerDown}
            onPointerMove={handleOverlayPointerMove}
            onPointerUp={handleOverlayPointerEnd}
            onPointerCancel={handleOverlayPointerEnd}
            onLostPointerCapture={() => {
              dragPointerIdRef.current = null;
              setIsDraggingOverlay(false);
            }}
            onKeyDown={handleOverlayKeyDown}
            aria-label="Drag or use arrow keys to reposition track overlay"
            title="Drag or use arrow keys to position track info"
            style={{
              left: `${trackOverlay.x * 100}%`,
              top: `${trackOverlay.y * 100}%`,
              transform: 'translate(-50%, -50%)',
              touchAction: 'none',
            }}
            className={`absolute z-20 min-w-[44px] min-h-[44px] px-2.5 py-1.5 rounded-full border text-[11px] font-mono-tech flex items-center gap-1.5 select-none transition-opacity ${
              isDraggingOverlay
                ? 'cursor-grabbing bg-[#d97736] text-[#14110f] border-[#f5efe4] opacity-100 shadow-lg'
                : 'cursor-grab bg-[#14110f]/80 text-[#f3ede2] border-[#f3ede2]/25 opacity-60 hover:opacity-100 focus-visible:opacity-100'
            }`}
          >
            <Move size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Move Card</span>
          </button>
        )}

        <div className="visually-hidden" aria-live="polite">
          {overlayLiveNotice}
        </div>

        {/* Drag-and-drop file cue */}
        {isDragOver && (
          <div className="absolute inset-0 z-30 bg-[#14110f]/85 border-2 border-dashed border-[#e5a94e] rounded-xl flex flex-col items-center justify-center p-6 text-center pointer-events-none">
            <div className="w-14 h-14 rounded-2xl workbench-card flex items-center justify-center text-[#e5a94e] mb-3">
              <Upload size={26} aria-hidden="true" />
            </div>
            <p className="font-display text-xl text-[#f3ede2]">Drop Audio or Cover Art Here</p>
            <p className="text-xs font-mono-tech text-[#b4a897] mt-1">
              MP3 / WAV / FLAC loads track · PNG / JPG sets cover art
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
