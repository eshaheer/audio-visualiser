import { useState, useEffect, useRef, useCallback } from 'react';

export type AudioInputMode = 'file' | 'mic';

export interface AudioAnalyzerControls {
  audioFile: File | null;
  trackName: string;
  inputMode: AudioInputMode;
  isMicActive: boolean;
  micError: string | null;
  isPlaying: boolean;
  isLooping: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  analyser: AnalyserNode | null;
  audioContext: AudioContext | null;
  recorderDestination: MediaStreamAudioDestinationNode | null;
  loadAudioFile: (file: File, options?: { autoplay?: boolean; displayName?: string }) => Promise<void>;
  startMic: () => Promise<void>;
  stopMic: () => void;
  setInputMode: (mode: AudioInputMode) => void;
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
  setIsMuted: (mute: boolean) => void;
  setIsLooping: (loop: boolean) => void;
}

export const useAudioAnalyzer = (): AudioAnalyzerControls => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [trackName, setTrackName] = useState<string>('No track loaded');
  const [inputMode, setInputModeState] = useState<AudioInputMode>('file');
  const [isMicActive, setIsMicActive] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [isFilePlaying, setIsFilePlaying] = useState<boolean>(false);
  const [isLooping, setIsLoopingState] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolumeState] = useState<number>(0.85);
  const [isMuted, setIsMutedState] = useState<boolean>(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [recorderDestination, setRecorderDestination] = useState<MediaStreamAudioDestinationNode | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const fileSourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const micSourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const recorderDestNodeRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Initialize HTMLAudioElement once
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.loop = true;
    audioRef.current = audio;

    const handlePlay = () => setIsFilePlaying(true);
    const handlePause = () => setIsFilePlaying(false);
    const handleDurationChange = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const handleEnded = () => {
      setIsFilePlaying(false);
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
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Sync loop property
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = isLooping;
    }
  }, [isLooping]);

  // Track time updates during playback
  useEffect(() => {
    const updateTime = () => {
      if (audioRef.current && isFilePlaying) {
        setCurrentTime(audioRef.current.currentTime);
        animationFrameRef.current = requestAnimationFrame(updateTime);
      }
    };

    if (isFilePlaying) {
      animationFrameRef.current = requestAnimationFrame(updateTime);
    } else if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isFilePlaying]);

  // Adjust volume / mute on speaker gain node
  useEffect(() => {
    if (gainNodeRef.current && audioContextRef.current) {
      const currentGain = isMuted ? 0 : volume;
      gainNodeRef.current.gain.setTargetAtTime(currentGain, audioContextRef.current.currentTime, 0.015);
    }
  }, [volume, isMuted]);

  const ensureAudioGraph = useCallback(() => {
    if (!audioContextRef.current) {
      const AudioContextClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;
      setAudioContext(ctx);

      const analyserNode = ctx.createAnalyser();
      analyserNode.fftSize = 2048; // 1024 bins (~21.5Hz/bin at 44.1kHz for accurate sub-bass)
      analyserNode.smoothingTimeConstant = 0.82;
      analyserNodeRef.current = analyserNode;
      setAnalyser(analyserNode);

      const gainNode = ctx.createGain();
      gainNode.gain.value = isMuted ? 0 : volume;
      gainNodeRef.current = gainNode;

      const recorderDest = ctx.createMediaStreamDestination();
      recorderDestNodeRef.current = recorderDest;
      setRecorderDestination(recorderDest);

      if (audioRef.current && !fileSourceNodeRef.current) {
        const fileSource = ctx.createMediaElementSource(audioRef.current);
        fileSourceNodeRef.current = fileSource;
        fileSource.connect(analyserNode);
      }

      // Default file wiring: Analyser -> Speaker Gain -> Speakers + Recorder
      analyserNode.connect(gainNode);
      gainNode.connect(ctx.destination);
      analyserNode.connect(recorderDest);
    }
    return audioContextRef.current;
  }, [isMuted, volume]);

  const stopMic = useCallback(() => {
    if (micSourceNodeRef.current) {
      try {
        micSourceNodeRef.current.disconnect();
      } catch {
        // Ignore already disconnected node
      }
      micSourceNodeRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }

    // Reconnect speaker output & file source for file mode
    if (analyserNodeRef.current && gainNodeRef.current) {
      try {
        analyserNodeRef.current.connect(gainNodeRef.current);
      } catch {
        // Ignore if already connected
      }
    }
    if (fileSourceNodeRef.current && analyserNodeRef.current) {
      try {
        fileSourceNodeRef.current.connect(analyserNodeRef.current);
      } catch {
        // Ignore if already connected
      }
    }

    setIsMicActive(false);
  }, []);

  const startMic = useCallback(async () => {
    setMicError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Live microphone capture is not supported in this browser.');
      return;
    }

    // Pause file playback if active
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }

    stopMic();

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const ctx = ensureAudioGraph();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      // Disconnect file source and speaker gain to eliminate feedback while mic is live
      if (fileSourceNodeRef.current) {
        try {
          fileSourceNodeRef.current.disconnect();
        } catch {
          // Ignore
        }
      }
      if (analyserNodeRef.current && gainNodeRef.current) {
        try {
          analyserNodeRef.current.disconnect(gainNodeRef.current);
        } catch {
          // Ignore
        }
      }

      const micSource = ctx.createMediaStreamSource(stream);
      micSourceNodeRef.current = micSource;
      micStreamRef.current = stream;

      if (analyserNodeRef.current) {
        micSource.connect(analyserNodeRef.current);
      }

      setInputModeState('mic');
      setIsMicActive(true);
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow mic access in your browser to run Live Mic mode.'
          : 'Could not access microphone. Check that a mic is connected and enabled.';
      setMicError(msg);
      setIsMicActive(false);
    }
  }, [ensureAudioGraph, stopMic]);

  const setInputMode = useCallback(
    (mode: AudioInputMode) => {
      if (mode === 'file') {
        stopMic();
        setMicError(null);
        setInputModeState('file');
      } else {
        setInputModeState('mic');
      }
    },
    [stopMic]
  );

  const loadAudioFile = useCallback(
    async (file: File, options?: { autoplay?: boolean; displayName?: string }) => {
      if (!audioRef.current) return;

      stopMic();
      setMicError(null);
      setInputModeState('file');

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }

      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;
      audioRef.current.src = url;
      audioRef.current.load();

      setAudioFile(file);
      setTrackName(options?.displayName ?? file.name.replace(/\.[^/.]+$/, ''));
      setCurrentTime(0);
      setIsFilePlaying(false);

      const ctx = ensureAudioGraph();

      if (options?.autoplay) {
        try {
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }
          await audioRef.current.play();
        } catch (err) {
          console.error('Auto-playback failed:', err);
        }
      }
    },
    [ensureAudioGraph, stopMic]
  );

  const play = useCallback(async () => {
    if (inputMode === 'mic') {
      await startMic();
      return;
    }
    if (!audioRef.current) return;

    const ctx = ensureAudioGraph();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    audioRef.current.play().catch((err) => {
      console.error('Playback failed:', err);
    });
  }, [ensureAudioGraph, inputMode, startMic]);

  const pause = useCallback(() => {
    if (inputMode === 'mic') {
      stopMic();
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
  }, [inputMode, stopMic]);

  const stop = useCallback(() => {
    if (inputMode === 'mic') {
      stopMic();
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
    }
  }, [inputMode, stopMic]);

  const seek = useCallback((time: number) => {
    if (audioRef.current && inputMode === 'file') {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, [inputMode]);

  const setVolume = useCallback((vol: number) => {
    setVolumeState(Math.max(0, Math.min(1, vol)));
  }, []);

  const setIsMuted = useCallback((mute: boolean) => {
    setIsMutedState(mute);
  }, []);

  const setIsLooping = useCallback((loop: boolean) => {
    setIsLoopingState(loop);
  }, []);

  return {
    audioFile,
    trackName,
    inputMode,
    isMicActive,
    micError,
    isPlaying: inputMode === 'mic' ? isMicActive : isFilePlaying,
    isLooping,
    currentTime,
    duration,
    volume,
    isMuted,
    analyser,
    audioContext,
    recorderDestination,
    loadAudioFile,
    startMic,
    stopMic,
    setInputMode,
    play,
    pause,
    stop,
    seek,
    setVolume,
    setIsMuted,
    setIsLooping,
  };
};
