import React, { useState } from 'react';
import { useAudioAnalyzer } from './hooks/useAudioAnalyzer';
import { Sidebar } from './components/Sidebar';
import { PlayerControls } from './components/PlayerControls';
import { VisualizerCanvas } from './components/VisualizerCanvas';
import type { VisualizerOptions } from './utils/visualizerDrawers';
import { Radio } from 'lucide-react';

export const App: React.FC = () => {
  // 1. Audio controls hook
  const {
    audioFile,
    trackName,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    analyser,
    loadAudioFile,
    play,
    pause,
    stop,
    seek,
    setVolume,
    setIsMuted,
    recorderDestination
  } = useAudioAnalyzer();

  // 2. Custom visualizer options state
  const [options, setOptions] = useState<VisualizerOptions>({
    style: 'bars',
    barWidth: 4,
    density: 0.6,
    primaryColor: '#ec4899', // Default Synthwave Pink
    secondaryColor: '#f97316', // Default Synthwave Orange
    backgroundColor: '#030712', // Dark background
    sensitivity: 2.0,
    glowEnabled: true
  });

  // 3. Background Art overlays state
  const [backgroundImageFile, setBackgroundImageFile] = useState<File | null>(null);
  const [bgOpacity, setBgOpacity] = useState<number>(0.3);
  const [bgBlur, setBgBlur] = useState<number>(12);

  // 4. Circular Logo states
  const [logoImageFile, setLogoImageFile] = useState<File | null>(null);
  const [logoOpacity, setLogoOpacity] = useState<number>(1.0);

  // 5. Recording state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingElapsed, setRecordingElapsed] = useState<number>(0);

  // Handlers
  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      loadAudioFile(file);
    }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const handleToggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
    } else {
      // Auto-play audio if not playing during recording start
      if (!isPlaying && audioFile) {
        play();
      }
      setIsRecording(true);
    }
  };

  return (
    <div 
      className="w-screen h-screen flex flex-col lg:flex-row bg-[#030712] overflow-hidden select-none font-sans relative"
      style={{
        '--primary-color': options.primaryColor,
        '--secondary-color': options.secondaryColor,
      } as React.CSSProperties}
    >
      
      {/* Abstract background ambient glowing elements */}
      <div 
        className="absolute top-[-20%] left-[-10%] w-[50%] h-[60%] rounded-full opacity-15 pointer-events-none transition-all duration-1000"
        style={{
          background: `radial-gradient(circle, ${options.primaryColor} 0%, transparent 70%)`,
          filter: 'blur(100px)'
        }}
      />
      <div 
        className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[60%] rounded-full opacity-15 pointer-events-none transition-all duration-1000"
        style={{
          background: `radial-gradient(circle, ${options.secondaryColor} 0%, transparent 70%)`,
          filter: 'blur(100px)'
        }}
      />

      {/* Control panel Sidebar */}
      <Sidebar
        options={options}
        setOptions={setOptions}
        backgroundImageFile={backgroundImageFile}
        setBackgroundImageFile={setBackgroundImageFile}
        bgOpacity={bgOpacity}
        setBgOpacity={setBgOpacity}
        bgBlur={bgBlur}
        setBgBlur={setBgBlur}
        logoImageFile={logoImageFile}
        setLogoImageFile={setLogoImageFile}
        logoOpacity={logoOpacity}
        setLogoOpacity={setLogoOpacity}
        isRecording={isRecording}
        onToggleRecording={handleToggleRecording}
        recordingElapsed={recordingElapsed}
        audioFile={audioFile}
        onAudioUpload={handleAudioUpload}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 h-full p-6 flex flex-col gap-6 overflow-hidden min-w-0 z-10">
        
        {/* Canvas Visualizer window */}
        <div className="flex-1 min-h-0 relative rounded-xl">
          <VisualizerCanvas
            analyser={analyser}
            isPlaying={isPlaying}
            options={options}
            backgroundImageFile={backgroundImageFile}
            bgOpacity={bgOpacity}
            bgBlur={bgBlur}
            logoImageFile={logoImageFile}
            logoOpacity={logoOpacity}
            isRecording={isRecording}
            onRecordingStop={() => setIsRecording(false)}
            onRecordingProgress={(elapsed) => setRecordingElapsed(elapsed)}
            recorderDestination={recorderDestination}
          />

          {/* Recording Status Overlay */}
          {isRecording && (
            <div className="absolute top-4 left-4 right-4 py-3 px-4 glass-panel border-red-500/20 rounded-xl flex items-center justify-between pointer-events-none animate-pulse-record">
              <div className="flex items-center gap-2 text-red-500 font-semibold text-xs tracking-wider uppercase">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping shrink-0" />
                <span>REC • Compilation in progress</span>
              </div>
              <p className="text-[10px] text-gray-400 font-medium">
                Keep this tab active. Audio & Canvas tracks are mixing in high fidelity.
              </p>
            </div>
          )}

          {/* No Track Alert Overlay */}
          {!audioFile && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm rounded-xl">
              <div className="p-4 bg-purple-600/10 border border-purple-500/25 rounded-2xl text-purple-400 mb-4 animate-bounce">
                <Radio size={36} />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">No Audio Track Loaded</h2>
              <p className="text-sm text-gray-400 text-center max-w-sm px-6">
                Drag or upload an audio file in the sidebar to start customizing and visualizing your soundwaves.
              </p>
            </div>
          )}
        </div>

        {/* Media Control Bar */}
        <PlayerControls
          isPlaying={isPlaying}
          trackName={trackName}
          currentTime={currentTime}
          duration={duration}
          volume={volume}
          isMuted={isMuted}
          onPlayPause={handlePlayPause}
          onStop={stop}
          onSeek={seek}
          onVolumeChange={setVolume}
          onToggleMute={() => setIsMuted(!isMuted)}
          hasAudio={!!audioFile}
        />
        
      </main>
    </div>
  );
};

export default App;
