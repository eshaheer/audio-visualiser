import React from 'react';
import {
  Play,
  Pause,
  Square,
  Volume2,
  VolumeX,
  Disc3,
  Mic,
  MicOff,
  Repeat,
} from 'lucide-react';
import type { AudioInputMode } from '../hooks/useAudioAnalyzer';

interface PlayerControlsProps {
  inputMode: AudioInputMode;
  isMicActive: boolean;
  isPlaying: boolean;
  isLooping: boolean;
  trackName: string;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  hasAudio: boolean;
  onPlayPause: () => void;
  onStop: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleLoop: () => void;
}

export const PlayerControls: React.FC<PlayerControlsProps> = ({
  inputMode,
  isMicActive,
  isPlaying,
  isLooping,
  trackName,
  currentTime,
  duration,
  volume,
  isMuted,
  hasAudio,
  onPlayPause,
  onStop,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleLoop,
}) => {
  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volPct = (isMuted ? 0 : volume) * 100;

  return (
    <section
      aria-label="Audio transport controls"
      className="workbench-panel rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3.5 lg:gap-5"
    >
      {/* 1. Deck Readout (Left) */}
      <div className="flex items-center gap-3 lg:w-64 min-w-0">
        <div
          className={`w-11 h-11 rounded-xl workbench-well flex items-center justify-center shrink-0 ${
            isPlaying ? 'text-[#e5a94e]' : 'text-[#9c8f7e]'
          }`}
        >
          {inputMode === 'mic' ? (
            <Mic size={19} aria-hidden="true" />
          ) : (
            <Disc3
              size={20}
              className={isPlaying ? 'animate-spin' : ''}
              style={{ animationDuration: '5s' }}
              aria-hidden="true"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isPlaying
                  ? inputMode === 'mic'
                    ? 'bg-[#c94a38] animate-rec-pulse'
                    : 'bg-[#6ea87a]'
                  : 'bg-[#5c5246]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[11px] font-mono-tech uppercase tracking-wider text-[#b4a897]">
              {inputMode === 'mic'
                ? isMicActive
                  ? 'Live Mic Active'
                  : 'Mic Standby'
                : isPlaying
                  ? 'Playing'
                  : hasAudio
                    ? 'Cue Ready'
                    : 'Idle Deck'}
            </span>
          </div>
          <p
            className="text-sm font-semibold text-[#f3ede2] truncate mt-0.5"
            title={inputMode === 'mic' ? 'Microphone Input' : trackName}
          >
            {inputMode === 'mic' ? 'Desk Microphone Input' : trackName}
          </p>
        </div>
      </div>

      {/* 2. Transport & Timeline Scrubber (Center) */}
      <div className="flex-1 flex flex-col gap-1.5 min-w-0">
        {inputMode === 'file' ? (
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="text-xs font-mono-tech text-[#b4a897] w-11 text-right tabular-nums shrink-0">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              aria-label="Track playback position"
              aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              disabled={!hasAudio}
              style={{ '--slider-progress': `${progressPct}%` } as React.CSSProperties}
              className="studio-slider flex-1"
            />
            <span className="text-xs font-mono-tech text-[#9c8f7e] w-11 tabular-nums shrink-0">
              {formatTime(duration)}
            </span>
          </div>
        ) : (
          <div className="min-h-[44px] px-3.5 rounded-xl workbench-well flex items-center justify-between gap-2 text-xs font-mono-tech text-[#b4a897]">
            <span>{isMicActive ? 'Listening to room / line-in signal...' : 'Press Start Mic to visualize live audio'}</span>
            <span className="text-[#6ea87a] shrink-0 hidden sm:inline">Speakers muted (no feedback)</span>
          </div>
        )}

        {/* Transport Buttons Row */}
        <div className="flex items-center justify-center gap-2.5">
          {inputMode === 'file' && (
            <button
              type="button"
              onClick={onStop}
              disabled={!hasAudio}
              aria-label="Stop playback"
              className={`tactile-btn min-w-[44px] min-h-[44px] px-3 rounded-xl border flex items-center justify-center ${
                hasAudio
                  ? 'border-[#f3ede2]/12 bg-[#221d19] hover:bg-[#2c2520] text-[#f3ede2] cursor-pointer'
                  : 'border-[#f3ede2]/5 bg-[#161311] text-[#5c5246] cursor-not-allowed'
              }`}
            >
              <Square size={15} fill={hasAudio ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onPlayPause}
            disabled={inputMode === 'file' && !hasAudio}
            aria-label={
              inputMode === 'mic'
                ? isMicActive
                  ? 'Stop microphone'
                  : 'Start microphone'
                : isPlaying
                  ? 'Pause track'
                  : 'Play track'
            }
            className={`tactile-btn min-w-[118px] min-h-[44px] px-5 rounded-full font-semibold text-sm flex items-center justify-center gap-2 ${
              inputMode === 'mic'
                ? isMicActive
                  ? 'bg-[#c94a38] hover:bg-[#d65745] text-[#f5efe4] shadow-md cursor-pointer'
                  : 'bg-[#d97736] hover:bg-[#e58444] text-[#14110f] shadow-md cursor-pointer'
                : hasAudio
                  ? 'bg-[#d97736] hover:bg-[#e58444] text-[#14110f] shadow-md cursor-pointer'
                  : 'bg-[#25201c] text-[#6d6255] border border-[#f3ede2]/8 cursor-not-allowed'
            }`}
          >
            {inputMode === 'mic' ? (
              isMicActive ? (
                <>
                  <MicOff size={16} aria-hidden="true" />
                  <span>Stop Mic</span>
                </>
              ) : (
                <>
                  <Mic size={16} aria-hidden="true" />
                  <span>Start Mic</span>
                </>
              )
            ) : isPlaying ? (
              <>
                <Pause size={16} fill="currentColor" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={16} fill="currentColor" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>

          {inputMode === 'file' && (
            <button
              type="button"
              onClick={onToggleLoop}
              aria-pressed={isLooping}
              aria-label="Loop playback"
              title={isLooping ? 'Looping enabled' : 'Looping disabled'}
              className={`tactile-btn min-w-[44px] min-h-[44px] px-3 rounded-xl border flex items-center justify-center cursor-pointer ${
                isLooping
                  ? 'border-[#e5a94e]/50 bg-[#d97736]/18 text-[#e5a94e]'
                  : 'border-[#f3ede2]/12 bg-[#221d19] hover:bg-[#2c2520] text-[#9c8f7e]'
              }`}
            >
              <Repeat size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 3. Monitor Speaker Gain (Right) */}
      <div className="flex items-center justify-between lg:justify-end gap-2.5 lg:w-52">
        <button
          type="button"
          onClick={onToggleMute}
          disabled={inputMode === 'mic' || !hasAudio}
          aria-label={isMuted ? 'Unmute monitor speakers' : 'Mute monitor speakers'}
          title="Monitor speaker mute (recording stays at full level)"
          className={`tactile-btn min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center shrink-0 ${
            inputMode === 'file' && hasAudio
              ? 'border-[#f3ede2]/12 bg-[#221d19] hover:bg-[#2c2520] text-[#f3ede2] cursor-pointer'
              : 'border-[#f3ede2]/5 bg-[#161311] text-[#5c5246] cursor-not-allowed'
          }`}
        >
          {isMuted || inputMode === 'mic' ? (
            <VolumeX size={18} aria-hidden="true" />
          ) : (
            <Volume2 size={18} aria-hidden="true" />
          )}
        </button>

        <div className="flex-1 lg:w-28 lg:flex-none flex items-center gap-2">
          <input
            type="range"
            aria-label="Monitor speaker volume"
            aria-valuetext={`${Math.round(volPct)}%`}
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            disabled={inputMode === 'mic' || !hasAudio}
            style={{ '--slider-progress': `${volPct}%` } as React.CSSProperties}
            className="studio-slider w-full"
          />
          <span className="text-[11px] font-mono-tech text-[#9c8f7e] w-8 text-right tabular-nums">
            {inputMode === 'mic' ? 'MUTE' : `${Math.round(volPct)}%`}
          </span>
        </div>
      </div>
    </section>
  );
};
