import React, { useRef, useEffect, useState } from 'react';
import { 
  initParticleField, 
  drawBackground, 
  drawBars, 
  drawRadial, 
  drawWaveform, 
  drawParticles,
  drawJelly,
  drawMirroredBars,
  getAudioMetrics
} from '../utils/visualizerDrawers';
import type { VisualizerOptions, Particle } from '../utils/visualizerDrawers';

interface VisualizerCanvasProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  options: VisualizerOptions;
  backgroundImageFile: File | null;
  bgOpacity: number;
  bgBlur: number;
  logoImageFile: File | null;
  logoOpacity: number;
  isRecording: boolean;
  onRecordingStop: () => void;
  onRecordingProgress: (elapsedSeconds: number) => void;
  recorderDestination: MediaStreamAudioDestinationNode | null;
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({
  analyser,
  isPlaying,
  options,
  backgroundImageFile,
  bgOpacity,
  bgBlur,
  logoImageFile,
  logoOpacity,
  isRecording,
  onRecordingStop,
  onRecordingProgress,
  recorderDestination
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  
  // Image states
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [logoImage, setLogoImage] = useState<HTMLImageElement | null>(null);
  const logoRotationRef = useRef<number>(0);

  // Recording-related refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);
  const recordingTimerIntervalRef = useRef<any>(null);

  // Load background image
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

  // Load logo image
  useEffect(() => {
    if (!logoImageFile) {
      setLogoImage(null);
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(logoImageFile);
    img.src = url;
    img.onload = () => setLogoImage(img);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [logoImageFile]);

  // Initialize/rebuild particles when density changes
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const count = Math.max(10, Math.floor(150 * options.density));
    particlesRef.current = initParticleField(count, canvas.width, canvas.height);
  }, [options.density, options.style]);

  // Resize canvas handler (with Device Pixel Ratio support for crisp rendering)
  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }

    // Reinitialize particles to fit the new canvas size
    const count = Math.max(10, Math.floor(150 * options.density));
    particlesRef.current = initParticleField(count, rect.width, rect.height);
  };

  // Set up resize observer
  useEffect(() => {
    resizeCanvas();
    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    return () => {
      resizeObserver.disconnect();
    };
  }, [options.density]);

  // Core Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Buffer arrays for analyzer data
    const bufferLength = analyser ? analyser.frequencyBinCount : 256;
    const frequencyData = new Uint8Array(bufferLength);
    const timeData = new Uint8Array(bufferLength);

    const render = () => {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);

      // Fetch audio data
      let bass = 0;
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(frequencyData);
        analyser.getByteTimeDomainData(timeData);
        
        // Extract metrics for logo rotation & backgrounds
        const metrics = getAudioMetrics(frequencyData);
        bass = metrics.bass;
      } else {
        // Fallback mockup data when paused/no audio so the screen isn't static
        const time = Date.now() * 0.003;
        for (let i = 0; i < bufferLength; i++) {
          frequencyData[i] = Math.max(0, Math.sin(i * 0.05 + time) * 30 + 10);
          timeData[i] = 128 + Math.sin(i * 0.1 + time) * 15;
        }
      }

      // 1. Draw background image / solid color
      drawBackground(ctx, w, h, options.backgroundColor, bgImage, bgOpacity, bgBlur);

      // 2. Rotate radial logo if playing
      if (isPlaying && options.style === 'radial') {
        // Rotate logo slightly based on bass
        logoRotationRef.current += 0.005 + bass * 0.02;
      }

      // 3. Draw active visualizer
      switch (options.style) {
        case 'bars':
          drawBars(ctx, frequencyData, w, h, options);
          break;
        case 'radial':
          drawRadial(ctx, frequencyData, w, h, logoImage, logoRotationRef.current, logoOpacity, options);
          break;
        case 'waveform':
          drawWaveform(ctx, timeData, w, h, options);
          break;
        case 'particles':
          drawParticles(ctx, frequencyData, w, h, particlesRef.current, options);
          break;
        case 'jelly':
          drawJelly(ctx, frequencyData, w, h, options);
          break;
        case 'mirrored-bars':
          drawMirroredBars(ctx, frequencyData, w, h, options);
          break;
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [analyser, isPlaying, options, bgImage, bgOpacity, bgBlur, logoImage, logoOpacity]);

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
  }, [isRecording]);

  const getSupportedMimeType = () => {
    const types = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4;codecs=h264,aac',
      'video/mp4'
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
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

    // 1. Capture Canvas Stream (30 FPS)
    const canvasStream = canvas.captureStream(30);
    const tracks = [...canvasStream.getVideoTracks()];

    // 2. Mix Web Audio API Node stream if available
    if (recorderDestination && recorderDestination.stream.getAudioTracks().length > 0) {
      const audioTrack = recorderDestination.stream.getAudioTracks()[0];
      tracks.push(audioTrack);
    }

    const combinedStream = new MediaStream(tracks);
    const mimeType = getSupportedMimeType();

    try {
      const recorder = new MediaRecorder(combinedStream, {
        mimeType: mimeType || undefined,
        videoBitsPerSecond: 6000000 // 6 Mbps high definition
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
        
        // Trigger save download
        const a = document.createElement('a');
        a.href = url;
        const fileExt = blobMime.includes('mp4') ? 'mp4' : 'webm';
        a.download = `audio-visualizer-export-${Date.now()}.${fileExt}`;
        document.body.appendChild(a);
        a.click();
        
        // Clean up
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 100);

        onRecordingStop();
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250); // Slice recording chunks every 250ms

      // Setup clock timer for progress
      if (recordingTimerIntervalRef.current) {
        clearInterval(recordingTimerIntervalRef.current);
      }
      
      recordingTimerIntervalRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
        onRecordingProgress(elapsed);
      }, 1000);

    } catch (e) {
      console.error('Failed to start MediaRecorder:', e);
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

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden rounded-xl bg-black shadow-2xl">
      <canvas 
        ref={canvasRef} 
        className="block w-full h-full object-cover transition-all duration-300"
      />
      {/* Decorative Canvas border overlay */}
      <div className="absolute inset-0 border border-white/5 pointer-events-none rounded-xl" />
    </div>
  );
};
