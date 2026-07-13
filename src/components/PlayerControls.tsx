import React from 'react';
import { Play, Pause, Square, Volume2, VolumeX, Music } from 'lucide-react';

interface PlayerControlsProps {
  isPlaying: boolean;
  trackName: string;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  onPlayPause: () => void;
  onStop: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  hasAudio: boolean;
}

export const PlayerControls: React.FC<PlayerControlsProps> = ({
  isPlaying,
  trackName,
  currentTime,
  duration,
  volume,
  isMuted,
  onPlayPause,
  onStop,
  onSeek,
  onVolumeChange,
  onToggleMute,
  hasAudio
}) => {
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds === Infinity) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSeek(parseFloat(e.target.value));
  };

  return (
    <div className="w-full glass-panel border border-white/10 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4 md:gap-6 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
      
      {/* 1. Track Info (Left) */}
      <div className="flex items-center gap-3 w-full md:w-1/4 min-w-0">
        <div className="p-2.5 bg-purple-600/20 border border-purple-500/30 rounded-xl text-purple-400 shrink-0">
          <Music size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-white truncate" title={trackName}>
            {trackName}
          </h2>
          <p className="text-[10px] text-gray-400 mt-0.5 tracking-wider uppercase font-medium">
            {isPlaying ? 'Now Playing' : 'Stopped'}
          </p>
        </div>
      </div>

      {/* 2. Playback / Scrubber Center (Middle) */}
      <div className="flex-1 flex flex-col items-center gap-2 w-full">
        {/* Seek Bar + Timing */}
        <div className="w-full flex items-center gap-3">
          <span className="text-[11px] font-mono text-gray-400 w-10 text-right">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={currentTime}
            onChange={handleSeekChange}
            disabled={!hasAudio}
            style={{ '--value-percent': `${duration ? (currentTime / duration) * 100 : 0}%` } as React.CSSProperties}
            className="flex-1 premium-slider cursor-pointer"
          />
          <span className="text-[11px] font-mono text-gray-400 w-10">
            {formatTime(duration)}
          </span>
        </div>

        {/* Buttons Controls */}
        <div className="flex items-center gap-3">
          {/* Stop Button */}
          <button
            onClick={onStop}
            disabled={!hasAudio}
            className={`p-2.5 rounded-xl border transition-all ${
              hasAudio
                ? 'border-white/5 bg-white/[0.02] text-gray-300 hover:bg-white/[0.06] hover:text-white cursor-pointer active:scale-95'
                : 'border-white/5 bg-transparent text-gray-600 cursor-not-allowed'
            }`}
            title="Stop Playback"
          >
            <Square size={16} fill={hasAudio ? "currentColor" : "none"} className="stroke-[1.5]" />
          </button>

          {/* Play/Pause Button */}
          <button
            onClick={onPlayPause}
            disabled={!hasAudio}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
              hasAudio
                ? 'bg-purple-600 hover:bg-purple-500 active:scale-95 text-white shadow-[0_4px_15px_rgba(147,51,234,0.3)] cursor-pointer'
                : 'bg-gray-800 text-gray-500 cursor-not-allowed border border-white/5'
            }`}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <Pause size={20} fill="currentColor" />
            ) : (
              <Play size={20} fill="currentColor" className="ml-1" />
            )}
          </button>
        </div>
      </div>

      {/* 3. Speaker Controls (Right) */}
      <div className="flex items-center gap-3 w-full md:w-1/4 justify-end">
        {/* Mute Button */}
        <button
          onClick={onToggleMute}
          disabled={!hasAudio}
          className={`p-2 rounded-lg border transition-colors ${
            hasAudio 
              ? 'border-white/5 hover:bg-white/5 text-gray-300 hover:text-white cursor-pointer' 
              : 'border-white/5 text-gray-600 cursor-not-allowed'
          }`}
          title={isMuted ? 'Unmute speakers' : 'Mute speakers (does not affect recording)'}
        >
          {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>

        {/* Volume Slider */}
        <div className="w-24 flex items-center">
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={isMuted ? 0 : volume}
            onChange={(e) => {
              onVolumeChange(parseFloat(e.target.value));
            }}
            disabled={!hasAudio}
            style={{ '--value-percent': `${(isMuted ? 0 : volume) * 100}%` } as React.CSSProperties}
            className="w-full premium-slider cursor-pointer"
            title="Local Listening Volume"
          />
        </div>
      </div>

    </div>
  );
};
