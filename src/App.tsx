import React, { useState, useEffect, useRef } from 'react';
import { useAudioAnalyzer } from './hooks/useAudioAnalyzer';
import { Sidebar } from './components/Sidebar';
import { PlayerControls } from './components/PlayerControls';
import { VisualizerCanvas } from './components/VisualizerCanvas';
import { SupportPage } from './components/SupportPage';
import { SocialLinksBar } from './components/SocialLinksBar';
import {
  ASPECT_RATIOS,
  DEFAULT_OVERLAY,
  buildPresetShareUrl,
  readPresetFromUrl,
} from './utils/presets';
import type {
  AspectRatioId,
  OverlayPresetPosition,
  TrackOverlaySettings,
  VisualizerOptions,
} from './utils/presets';
import { generateSampleTrackFile } from './utils/sampleTracks';
import type { SampleTrackPreset } from './utils/sampleTracks';
import { SITE_CONFIG } from './config/links';
import {
  Disc3,
  Heart,
  Mic,
  Sparkles,
  Upload,
  Sliders,
  Monitor,
  Smartphone,
  Square,
  RectangleVertical,
} from 'lucide-react';

type ActivePage = 'studio' | 'support';

const RATIO_ICONS: Record<AspectRatioId, React.ReactNode> = {
  '9:16': <Smartphone size={14} aria-hidden="true" />,
  '16:9': <Monitor size={14} aria-hidden="true" />,
  '1:1': <Square size={14} aria-hidden="true" />,
  '4:5': <RectangleVertical size={14} aria-hidden="true" />,
};

const RATIO_ORDER: AspectRatioId[] = ['9:16', '16:9', '1:1', '4:5'];

export const App: React.FC = () => {
  // Initial preset hydrated from shareable URL query params (if present)
  const [initialPreset] = useState(() => readPresetFromUrl());

  const [activePage, setActivePage] = useState<ActivePage>(() =>
    typeof window !== 'undefined' && window.location.hash === '#support' ? 'support' : 'studio'
  );

  // 1. Audio analyzer & input controls
  const {
    audioFile,
    trackName,
    inputMode,
    isMicActive,
    micError,
    isPlaying,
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
  } = useAudioAnalyzer();

  // 2. Visualizer & aspect ratio state
  const [options, setOptions] = useState<VisualizerOptions>(initialPreset.options);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>(initialPreset.aspectRatio);
  const [showWatermark, setShowWatermark] = useState<boolean>(initialPreset.showWatermark);

  // 3. Artwork & Track Overlay state
  const [backgroundImageFile, setBackgroundImageFile] = useState<File | null>(null);
  const [bgOpacity, setBgOpacity] = useState<number>(0.35);
  const [bgBlur, setBgBlur] = useState<number>(10);

  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [coverOpacity, setCoverOpacity] = useState<number>(1.0);
  const [trackOverlay, setTrackOverlay] = useState<TrackOverlaySettings>(DEFAULT_OVERLAY);

  // 4. Sample track & recording state
  const [isLoadingSample, setIsLoadingSample] = useState<SampleTrackPreset['id'] | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingElapsed, setRecordingElapsed] = useState<number>(0);

  const quickAudioInputRef = useRef<HTMLInputElement | null>(null);

  // Keep hash route synced for Support page & browser back/forward
  useEffect(() => {
    const onHashChange = () => {
      setActivePage(window.location.hash === '#support' ? 'support' : 'studio');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (page: ActivePage) => {
    setActivePage(page);
    if (page === 'support') {
      window.history.replaceState(null, '', `${window.location.search}#support`);
      document.title = `Support · ${SITE_CONFIG.siteName}`;
    } else {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      document.title = `${SITE_CONFIG.siteName} — Tactile Audio-to-Video Workbench`;
    }
  };

  // Handlers
  const handleAudioFileLoad = async (file: File, autoplay = false, customTitle?: string, customArtist?: string) => {
    await loadAudioFile(file, { autoplay, displayName: customTitle });
    setTrackOverlay((prev) => ({
      ...prev,
      title: customTitle ?? file.name.replace(/\.[^/.]+$/, ''),
      artist: customArtist ?? prev.artist,
    }));
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleAudioFileLoad(file, false);
    }
  };

  const handleLoadSampleTrack = async (presetId: SampleTrackPreset['id']) => {
    try {
      setIsLoadingSample(presetId);
      const { file, preset } = await generateSampleTrackFile(presetId);
      await handleAudioFileLoad(file, true, preset.title, preset.artist);
    } catch (err) {
      console.error('Failed to generate sample track:', err);
    } finally {
      setIsLoadingSample(null);
    }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      pause();
    } else {
      void play();
    }
  };

  const handleToggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
    } else {
      if (!isPlaying && inputMode === 'file' && audioFile) {
        void play();
      }
      setRecordingElapsed(0);
      setIsRecording(true);
    }
  };

  const handleSelectOverlayPreset = (preset: OverlayPresetPosition) => {
    let x = 0.06;
    let y = 0.86;
    if (preset === 'bottom-center') {
      x = 0.5;
      y = 0.86;
    } else if (preset === 'top-left') {
      x = 0.06;
      y = 0.14;
    } else if (preset === 'center') {
      x = 0.5;
      y = 0.5;
    }
    setTrackOverlay((prev) => ({
      ...prev,
      positionPreset: preset,
      x,
      y,
    }));
  };

  const handleUpdateOverlayPosition = (x: number, y: number) => {
    setTrackOverlay((prev) => ({
      ...prev,
      positionPreset: 'custom',
      x,
      y,
    }));
  };

  const handleCopyPresetLink = async (): Promise<boolean> => {
    const shareUrl = buildPresetShareUrl(options, aspectRatio, showWatermark);
    try {
      window.history.replaceState(null, '', shareUrl);
      await navigator.clipboard.writeText(shareUrl);
      return true;
    } catch {
      return false;
    }
  };

  const ratioSpec = ASPECT_RATIOS[aspectRatio];

  return (
    <div className="min-h-dvh flex flex-col bg-[#14110f] text-[#f3ede2] studio-grain">
      {/* Top Studio Workbench Header */}
      <header className="w-full border-b border-[#f3ede2]/10 bg-[#181411]/95 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigateTo('studio')}
            className="tactile-btn flex items-center gap-3 text-left min-h-[44px] pr-2 rounded-xl cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl workbench-well border border-[#e5a94e]/35 flex items-center justify-center text-[#e5a94e] shrink-0">
              <Disc3 size={20} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              {activePage === 'studio' ? (
                <h1 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#f3ede2] leading-none">
                  {SITE_CONFIG.siteName}
                </h1>
              ) : (
                <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#f3ede2] block leading-none">
                  {SITE_CONFIG.siteName}
                </span>
              )}
              <span className="text-[11px] font-mono-tech text-[#9c8f7e] block mt-1 truncate">
                {SITE_CONFIG.tagline}
              </span>
            </span>
          </button>
        </div>

        {/* Navigation: Studio vs Support */}
        <nav aria-label="Primary navigation" className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigateTo('studio')}
            aria-current={activePage === 'studio' ? 'page' : undefined}
            className={`tactile-btn min-h-[44px] px-3.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer ${
              activePage === 'studio'
                ? 'bg-[#2a231d] border-[#e5a94e]/60 text-[#f3ede2]'
                : 'border-[#f3ede2]/12 bg-[#1b1714] hover:bg-[#26201c] text-[#b4a897]'
            }`}
          >
            <Sliders size={15} aria-hidden="true" />
            <span>Studio</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('support')}
            aria-current={activePage === 'support' ? 'page' : undefined}
            className={`tactile-btn min-h-[44px] px-3.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer ${
              activePage === 'support'
                ? 'bg-[#d97736] border-[#e5a94e] text-[#14110f]'
                : 'border-[#e5a94e]/35 bg-[#d97736]/12 hover:bg-[#d97736]/22 text-[#f3ede2]'
            }`}
          >
            <Heart size={15} className={activePage === 'support' ? 'text-[#14110f]' : 'text-[#e5a94e]'} aria-hidden="true" />
            <span>Support / Tip Jar</span>
          </button>
        </nav>
      </header>

      {/* Main Content Area */}
      {activePage === 'support' ? (
        <SupportPage onBackToStudio={() => navigateTo('studio')} />
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100dvh-66px)] lg:overflow-hidden min-w-0">
          {/* Left / Top Primary Stage: Aspect Bar + Monitor + Transport */}
          <main className="flex-1 flex flex-col gap-3 sm:gap-4 p-3 sm:p-5 lg:h-full lg:overflow-hidden min-w-0">
            {/* Aspect Ratio Presets Bar */}
            <div className="workbench-panel rounded-2xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Canvas aspect ratio presets"
                className="flex flex-wrap items-center gap-1.5"
              >
                {RATIO_ORDER.map((id) => {
                  const spec = ASPECT_RATIOS[id];
                  const active = aspectRatio === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAspectRatio(id)}
                      aria-pressed={active}
                      className={`tactile-btn min-h-[44px] px-3 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                        active
                          ? 'bg-[#d97736] border-[#e5a94e] text-[#14110f] font-semibold'
                          : 'border-[#f3ede2]/10 bg-[#161311] hover:bg-[#241f1b] text-[#d6cbb9]'
                      }`}
                    >
                      {RATIO_ICONS[id]}
                      <span className="font-mono-tech">{spec.label}</span>
                      <span className="hidden xl:inline text-[11px] opacity-80">
                        {spec.platform}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono-tech text-[#9c8f7e] px-2">
                <span>Export:</span>
                <span className="text-[#e5a94e]">
                  {ratioSpec.width}×{ratioSpec.height}
                </span>
              </div>
            </div>

            {/* Framed Visualizer Monitor Stage */}
            <div className="relative flex-1 min-h-[300px] sm:min-h-[380px] lg:min-h-0 workbench-well rounded-2xl overflow-hidden flex items-center justify-center">
              <VisualizerCanvas
                analyser={analyser}
                audioContext={audioContext}
                isPlaying={isPlaying}
                options={options}
                aspectRatio={aspectRatio}
                backgroundImageFile={backgroundImageFile}
                bgOpacity={bgOpacity}
                bgBlur={bgBlur}
                coverImageFile={coverImageFile}
                coverOpacity={coverOpacity}
                trackOverlay={trackOverlay}
                onUpdateOverlayPosition={handleUpdateOverlayPosition}
                showWatermark={showWatermark}
                isRecording={isRecording}
                onRecordingStop={() => setIsRecording(false)}
                onRecordingProgress={(elapsed) => setRecordingElapsed(elapsed)}
                recorderDestination={recorderDestination}
                onDropAudioFile={(file) => void handleAudioFileLoad(file, true)}
                onDropCoverImage={(file) => setCoverImageFile(file)}
              />

              {/* Live Recording Status Banner */}
              {isRecording && (
                <div
                  role="status"
                  className="absolute top-3 left-3 right-3 z-30 py-2.5 px-4 rounded-xl bg-[#181411]/95 border border-[#c94a38]/60 flex flex-wrap items-center justify-between gap-2 pointer-events-none"
                >
                  <div className="flex items-center gap-2 text-[#f29b8e] font-mono-tech text-xs font-semibold uppercase tracking-wider">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#c94a38] animate-rec-pulse" />
                    <span>REC · {ratioSpec.label} Video Capture</span>
                  </div>
                  <p className="text-[11px] text-[#b4a897]">
                    Keep this tab visible while mixing canvas & audio.
                  </p>
                </div>
              )}

              {/* Warm Welcome / Quick-Start Overlay when no track is loaded */}
              {!audioFile && inputMode === 'file' && (
                <div className="absolute inset-0 z-10 flex items-center justify-center p-4 pointer-events-none">
                  <div className="pointer-events-auto max-w-md w-full workbench-panel rounded-2xl p-5 sm:p-6 text-center space-y-4 shadow-2xl">
                    <div className="space-y-1.5">
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3ede2]">
                        Ready on the Bench
                      </h2>
                      <p className="text-xs sm:text-sm text-[#b4a897] leading-relaxed">
                        Drop an audio file or cover art straight onto the monitor, test a built-in
                        synth loop, or plug in your live mic.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={() => void handleLoadSampleTrack('lofi-rhodes')}
                        disabled={Boolean(isLoadingSample)}
                        className="tactile-btn flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d97736] hover:bg-[#e58444] text-[#14110f] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Sparkles size={15} aria-hidden="true" />
                        <span>{isLoadingSample ? 'Rendering…' : 'Try Sample Beat'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => quickAudioInputRef.current?.click()}
                        className="tactile-btn flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#f3ede2]/15 bg-[#221d19] hover:bg-[#2c2520] text-[#f3ede2] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Upload size={15} className="text-[#e5a94e]" aria-hidden="true" />
                        <span>Upload Audio</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setInputMode('mic');
                        void startMic();
                      }}
                      className="tactile-btn w-full min-h-[44px] px-3 rounded-xl border border-[#f3ede2]/10 bg-[#161311] hover:bg-[#221d19] text-xs font-mono-tech text-[#b4a897] hover:text-[#f3ede2] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Mic size={14} className="text-[#c94a38]" aria-hidden="true" />
                      <span>Or Switch to Live Mic Mode</span>
                    </button>

                    <input
                      ref={quickAudioInputRef}
                      type="file"
                      accept="audio/*"
                      onChange={handleAudioUpload}
                      className="hidden"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Hardware Transport Bar */}
            <PlayerControls
              inputMode={inputMode}
              isMicActive={isMicActive}
              isPlaying={isPlaying}
              isLooping={isLooping}
              trackName={trackName}
              currentTime={currentTime}
              duration={duration}
              volume={volume}
              isMuted={isMuted}
              hasAudio={Boolean(audioFile)}
              onPlayPause={handlePlayPause}
              onStop={stop}
              onSeek={seek}
              onVolumeChange={setVolume}
              onToggleMute={() => setIsMuted(!isMuted)}
              onToggleLoop={() => setIsLooping(!isLooping)}
            />
          </main>

          {/* Right / Bottom Studio Control Rack */}
          <div className="px-3 pb-4 lg:p-0 lg:h-full">
            <Sidebar
              inputMode={inputMode}
              onSelectInputMode={setInputMode}
              isMicActive={isMicActive}
              micError={micError}
              onStartMic={() => void startMic()}
              onStopMic={stopMic}
              audioFile={audioFile}
              onAudioUpload={handleAudioUpload}
              onLoadSampleTrack={handleLoadSampleTrack}
              isLoadingSample={isLoadingSample}
              options={options}
              setOptions={setOptions}
              backgroundImageFile={backgroundImageFile}
              setBackgroundImageFile={setBackgroundImageFile}
              bgOpacity={bgOpacity}
              setBgOpacity={setBgOpacity}
              bgBlur={bgBlur}
              setBgBlur={setBgBlur}
              coverImageFile={coverImageFile}
              setCoverImageFile={setCoverImageFile}
              coverOpacity={coverOpacity}
              setCoverOpacity={setCoverOpacity}
              trackOverlay={trackOverlay}
              setTrackOverlay={setTrackOverlay}
              onSelectOverlayPreset={handleSelectOverlayPreset}
              showWatermark={showWatermark}
              setShowWatermark={setShowWatermark}
              onCopyPresetLink={handleCopyPresetLink}
              isRecording={isRecording}
              onToggleRecording={handleToggleRecording}
              recordingElapsed={recordingElapsed}
            />
          </div>
        </div>
      )}

      {/* Studio Footer with Socials & Tip Jar Link */}
      <footer className="w-full border-t border-[#f3ede2]/10 bg-[#161311] px-4 sm:px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#d6cbb9]">
            {SITE_CONFIG.siteName} · Built by{' '}
            <span className="text-[#e5a94e] font-semibold">{SITE_CONFIG.creatorName}</span>
          </p>
          <p className="text-[11px] font-mono-tech text-[#9c8f7e]">
            100% free with zero paywalls.{' '}
            <button
              type="button"
              onClick={() => navigateTo('support')}
              className="underline decoration-[#e5a94e]/60 underline-offset-2 text-[#e5a94e] hover:text-[#f5efe4] cursor-pointer"
            >
              Leave a tip if it helped
            </button>
          </p>
        </div>

        <SocialLinksBar variant="compact" />
      </footer>
    </div>
  );
};

export default App;
