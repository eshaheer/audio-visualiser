import { useState, useEffect, useRef } from 'react';

export interface AudioAnalyzerControls {
  audioFile: File | null;
  trackName: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  analyser: AnalyserNode | null;
  audioContext: AudioContext | null;
  loadAudioFile: (file: File) => void;
  play: () => void;
  pause: () => void;
  stop: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
  setIsMuted: (mute: boolean) => void;
  recorderDestination: MediaStreamAudioDestinationNode | null;
}

export const useAudioAnalyzer = (): AudioAnalyzerControls => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [trackName, setTrackName] = useState<string>('No track loaded');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolumeState] = useState<number>(0.8);
  const [isMuted, setIsMutedState] = useState<boolean>(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [recorderDestination, setRecorderDestination] = useState<MediaStreamAudioDestinationNode | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const recorderDestNodeRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Initialize the audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audioRef.current = audio;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleDurationChange = () => setDuration(audio.duration || 0);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Track time updates during playback
  useEffect(() => {
    const updateTime = () => {
      if (audioRef.current && isPlaying) {
        setCurrentTime(audioRef.current.currentTime);
        animationFrameRef.current = requestAnimationFrame(updateTime);
      }
    };

    if (isPlaying) {
      animationFrameRef.current = requestAnimationFrame(updateTime);
    } else if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying]);

  // Adjust volume / mute on gain node (for speaker play only)
  useEffect(() => {
    if (gainNodeRef.current && audioContextRef.current) {
      const currentGain = isMuted ? 0 : volume;
      gainNodeRef.current.gain.setTargetAtTime(currentGain, audioContextRef.current.currentTime, 0.01);
    }
  }, [volume, isMuted]);

  const initAudioGraph = (audioElement: HTMLAudioElement) => {
    if (audioContextRef.current) return;

    // Create context
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    audioContextRef.current = ctx;
    setAudioContext(ctx);

    // Create source node from HTMLAudioElement
    const source = ctx.createMediaElementSource(audioElement);
    sourceNodeRef.current = source;

    // Create analyser node
    const analyserNode = ctx.createAnalyser();
    analyserNode.fftSize = 512; // 256 frequency bins (perfect for details & performance)
    analyserNode.smoothingTimeConstant = 0.85; // smooth transitions
    analyserNodeRef.current = analyserNode;
    setAnalyser(analyserNode);

    // Create speaker Gain node
    const gainNode = ctx.createGain();
    gainNode.gain.value = isMuted ? 0 : volume;
    gainNodeRef.current = gainNode;

    // Create MediaStream destination for recording
    const recorderDest = ctx.createMediaStreamDestination();
    recorderDestNodeRef.current = recorderDest;
    setRecorderDestination(recorderDest);

    // Wire up: Source -> Analyser
    source.connect(analyserNode);

    // Analyser -> Speaker Gain -> Speakers (For local hearing)
    analyserNode.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Analyser -> MediaStream Destination (For recording at full volume)
    analyserNode.connect(recorderDest);
  };

  const loadAudioFile = (file: File) => {
    if (!audioRef.current) return;

    // Revoke old URL if exists
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }

    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    audioRef.current.src = url;
    audioRef.current.load();

    setAudioFile(file);
    setTrackName(file.name.replace(/\.[^/.]+$/, "")); // Strip extension for clean display
    setCurrentTime(0);
    setIsPlaying(false);

    // Attempt to initialize graph. Wait for user interaction to resume if context is suspended.
    if (!audioContextRef.current) {
      try {
        initAudioGraph(audioRef.current);
      } catch (err) {
        console.error('Failed to initialize AudioContext:', err);
      }
    }
  };

  const play = async () => {
    if (!audioRef.current) return;

    // Initialize graph if not done already
    if (!audioContextRef.current) {
      initAudioGraph(audioRef.current);
    }

    const ctx = audioContextRef.current;
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume();
    }

    audioRef.current.play().catch(err => {
      console.error('Playback failed:', err);
    });
  };

  const pause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
    }
  };

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const setVolume = (vol: number) => {
    const normalizedVol = Math.max(0, Math.min(1, vol));
    setVolumeState(normalizedVol);
  };

  const setIsMuted = (mute: boolean) => {
    setIsMutedState(mute);
  };

  return {
    audioFile,
    trackName,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    analyser,
    audioContext,
    loadAudioFile,
    play,
    pause,
    stop,
    seek,
    setVolume,
    setIsMuted,
    recorderDestination
  };
};
