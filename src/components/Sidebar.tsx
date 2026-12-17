import React, { useRef, useState } from 'react';
import {
  Music,
  SlidersHorizontal,
  Palette,
  Image as ImageIcon,
  Video,
  Trash2,
  Upload,
  Mic,
  Share2,
  Check,
  Disc3,
  Sparkles,
  FileAudio,
  Type,
} from 'lucide-react';
import { StudioSwitch } from './StudioSwitch';
import { SAMPLE_TRACKS } from '../utils/sampleTracks';
import type { SampleTrackPreset } from '../utils/sampleTracks';
import { STUDIO_PALETTES } from '../utils/presets';
import type {
  OverlayPresetPosition,
  TrackOverlaySettings,
  VisualizerOptions,
  VisualizerStyle,
} from '../utils/presets';
import type { AudioInputMode } from '../hooks/useAudioAnalyzer';
import { SITE_CONFIG } from '../config/links';

interface SidebarProps {
  inputMode: AudioInputMode;
  onSelectInputMode: (mode: AudioInputMode) => void;
  isMicActive: boolean;
  micError: string | null;
  onStartMic: () => void;
  onStopMic: () => void;
  audioFile: File | null;
  onAudioUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onLoadSampleTrack: (presetId: SampleTrackPreset['id']) => Promise<void>;
  isLoadingSample: SampleTrackPreset['id'] | null;
  options: VisualizerOptions;
  setOptions: React.Dispatch<React.SetStateAction<VisualizerOptions>>;
  backgroundImageFile: File | null;
  setBackgroundImageFile: (file: File | null) => void;
  bgOpacity: number;
  setBgOpacity: (val: number) => void;
  bgBlur: number;
  setBgBlur: (val: number) => void;
  coverImageFile: File | null;
  setCoverImageFile: (file: File | null) => void;
  coverOpacity: number;
  setCoverOpacity: (val: number) => void;
  trackOverlay: TrackOverlaySettings;
  setTrackOverlay: React.Dispatch<React.SetStateAction<TrackOverlaySettings>>;
  onSelectOverlayPreset: (preset: OverlayPresetPosition) => void;
  showWatermark: boolean;
  setShowWatermark: (val: boolean) => void;
  onCopyPresetLink: () => Promise<boolean>;
  isRecording: boolean;
  onToggleRecording: () => void;
  recordingElapsed: number;
}

const STUDIO_THEMES: { id: VisualizerStyle; label: string; note: string; tag?: string }[] = [
  { id: 'crt-scope', label: 'Oscilloscope CRT', note: 'Phosphor trace & grid', tag: 'Studio' },
  { id: 'vinyl-deck', label: 'Spinning Vinyl', note: 'Grooves & bass-synced RPM', tag: 'Studio' },
  { id: 'topo-waves', label: 'Topographic Waves', note: 'Layered ink contour lines', tag: 'Studio' },
  { id: 'bass-bloom', label: 'Bass-Reactive Bloom', note: '20–100Hz sub pulse & glow', tag: 'Studio' },
  { id: 'bars', label: 'Spectrum Bars', note: 'Peak-hold studio meter' },
  { id: 'radial', label: 'Radial Halo', note: 'Circular spectrum ring' },
  { id: 'mirrored-bars', label: 'Mirrored Horizon', note: 'Symmetrical lake bars' },
  { id: 'particles', label: 'Ember Particles', note: 'Reactive floating motes' },
];

const OVERLAY_POSITIONS: { id: OverlayPresetPosition; label: string }[] = [
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'top-left', label: 'Top Left' },
  { id: 'center', label: 'Center' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  inputMode,
  onSelectInputMode,
  isMicActive,
  micError,
  onStartMic,
  onStopMic,
  audioFile,
  onAudioUpload,
  onLoadSampleTrack,
  isLoadingSample,
  options,
  setOptions,
  backgroundImageFile,
  setBackgroundImageFile,
  bgOpacity,
  setBgOpacity,
  bgBlur,
  setBgBlur,
  coverImageFile,
  setCoverImageFile,
  coverOpacity,
  setCoverOpacity,
  trackOverlay,
  setTrackOverlay,
  onSelectOverlayPreset,
  showWatermark,
  setShowWatermark,
  onCopyPresetLink,
  isRecording,
  onToggleRecording,
  recordingElapsed,
}) => {
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [showSamplePicker, setShowSamplePicker] = useState<boolean>(false);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins}:${remainder.toString().padStart(2, '0')}`;
  };

  const handleCopyPreset = async () => {
    const ok = await onCopyPresetLink();
    setCopyStatus(ok ? 'copied' : 'failed');
    setTimeout(() => setCopyStatus('idle'), 2200);
  };

  const canRecord = inputMode === 'mic' ? isMicActive : Boolean(audioFile);

  const densityPct = ((options.density - 0.1) / 0.9) * 100;
  const thicknessPct = ((options.barWidth - 1) / 11) * 100;
  const sensitivityPct = ((options.sensitivity - 1) / 4) * 100;

  return (
    <aside
      aria-label="Studio controls"
      className="w-full lg:w-[370px] xl:w-[400px] shrink-0 workbench-panel lg:rounded-none lg:border-y-0 lg:border-l-0 rounded-2xl flex flex-col lg:h-full overflow-hidden"
    >
      {/* Scrollable Control Bench */}
      <div className="flex-1 lg:overflow-y-auto studio-scroll p-4 sm:p-5 space-y-7">
        {/* SECTION 01: AUDIO SOURCE */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#f3ede2]/10 pb-2">
            <h2 className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-widest text-[#e5a94e]">
              <Music size={14} aria-hidden="true" />
              <span>01 · Audio Source</span>
            </h2>
            <span className="text-[11px] font-mono-tech text-[#9c8f7e]">100% Local</span>
          </div>

          {/* Input Mode Segmented Control */}
          <div
            role="group"
            aria-label="Audio input mode"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl workbench-well"
          >
            <button
              type="button"
              onClick={() => onSelectInputMode('file')}
              aria-pressed={inputMode === 'file'}
              className={`tactile-btn min-h-[44px] rounded-lg px-3 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                inputMode === 'file'
                  ? 'bg-[#2a241f] text-[#f3ede2] border border-[#e5a94e]/40 shadow-sm'
                  : 'text-[#9c8f7e] hover:text-[#f3ede2]'
              }`}
            >
              <FileAudio size={15} aria-hidden="true" />
              <span>Audio File</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectInputMode('mic');
                if (!isMicActive) onStartMic();
              }}
              aria-pressed={inputMode === 'mic'}
              className={`tactile-btn min-h-[44px] rounded-lg px-3 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                inputMode === 'mic'
                  ? 'bg-[#2a241f] text-[#f3ede2] border border-[#c94a38]/60 shadow-sm'
                  : 'text-[#9c8f7e] hover:text-[#f3ede2]'
              }`}
            >
              <Mic size={15} aria-hidden="true" />
              <span>Live Mic</span>
            </button>
          </div>

          {inputMode === 'file' ? (
            <div className="space-y-2.5">
              <div className="relative border-2 border-dashed border-[#f3ede2]/15 hover:border-[#e5a94e]/55 rounded-xl p-4 text-center workbench-well transition-colors">
                <input
                  id="audio-file-input"
                  type="file"
                  accept="audio/*"
                  onChange={onAudioUpload}
                  aria-label="Upload audio file"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="mx-auto text-[#e5a94e] mb-2" size={22} aria-hidden="true" />
                <p className="text-sm font-medium text-[#f3ede2] truncate px-2">
                  {audioFile ? audioFile.name : 'Choose or drop an audio track'}
                </p>
                <p className="text-[11px] font-mono-tech text-[#9c8f7e] mt-1">
                  MP3, WAV, M4A, FLAC, OGG
                </p>
              </div>

              {/* Try With Sample Beats Button + Expandable Loop Picker */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowSamplePicker((prev) => !prev)}
                  aria-expanded={showSamplePicker}
                  className="tactile-btn w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e5a94e]/35 bg-[#d97736]/12 hover:bg-[#d97736]/20 text-[#f3ede2] text-xs font-semibold flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles size={15} className="text-[#e5a94e]" aria-hidden="true" />
                    <span>Load Sample Track (Built-in Synth Loops)</span>
                  </span>
                  <span className="font-mono-tech text-[11px] text-[#e5a94e]">
                    {showSamplePicker ? 'Hide' : '3 Loops'}
                  </span>
                </button>

                {showSamplePicker && (
                  <div className="grid grid-cols-1 gap-1.5 p-2 rounded-xl workbench-well">
                    {SAMPLE_TRACKS.map((preset) => {
                      const loadingThis = isLoadingSample === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={Boolean(isLoadingSample)}
                          onClick={() => onLoadSampleTrack(preset.id)}
                          className="tactile-btn min-h-[44px] px-3 py-2 rounded-lg workbench-card hover:border-[#e5a94e]/50 hover:bg-[#2a241f] text-left flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold text-[#f3ede2] truncate">
                              {preset.title}
                            </span>
                            <span className="block text-[11px] font-mono-tech text-[#9c8f7e]">
                              {preset.vibe} · {preset.bpm} BPM
                            </span>
                          </span>
                          <span className="text-[11px] font-mono-tech text-[#e5a94e] shrink-0">
                            {loadingThis ? 'Rendering…' : 'Load'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="workbench-card rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#f3ede2]">
                    {isMicActive ? 'Microphone Live' : 'Live Desk Visualizer'}
                  </p>
                  <p className="text-[11px] text-[#9c8f7e]">
                    Captures room or audio interface input directly in browser.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={isMicActive ? onStopMic : onStartMic}
                  className={`tactile-btn min-h-[44px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                    isMicActive
                      ? 'bg-[#c94a38] text-[#f5efe4]'
                      : 'bg-[#d97736] text-[#14110f]'
                  }`}
                >
                  {isMicActive ? 'Stop' : 'Enable Mic'}
                </button>
              </div>
              {micError && (
                <p role="alert" className="text-xs text-[#f29b8e] bg-[#c94a38]/15 border border-[#c94a38]/35 rounded-lg p-2.5">
                  {micError}
                </p>
              )}
            </div>
          )}
        </section>

        {/* SECTION 02: VISUALIZER THEMES */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#f3ede2]/10 pb-2">
            <h2 className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-widest text-[#e5a94e]">
              <Disc3 size={14} aria-hidden="true" />
              <span>02 · Studio Themes</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {STUDIO_THEMES.map((theme) => {
              const active = options.style === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, style: theme.id }))}
                  aria-pressed={active}
                  className={`tactile-btn min-h-[54px] p-2.5 rounded-xl border text-left cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'bg-[#2a231d] border-[#e5a94e] shadow-[inset_0_1px_0_rgba(255,248,235,0.08)]'
                      : 'workbench-card hover:bg-[#28221d] hover:border-[#f3ede2]/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="text-xs font-semibold text-[#f3ede2] leading-tight">
                      {theme.label}
                    </span>
                    {theme.tag && (
                      <span
                        className={`text-[9px] font-mono-tech uppercase px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-[#d97736] text-[#14110f] font-semibold'
                            : 'bg-[#100e0c] text-[#b4a897]'
                        }`}
                      >
                        {theme.tag}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-[#9c8f7e] mt-1 leading-tight">{theme.note}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION 03: CALIBRATION & PALETTE */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#f3ede2]/10 pb-2">
            <h2 className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-widest text-[#e5a94e]">
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>03 · Calibration & Tone</span>
            </h2>
          </div>

          <div className="workbench-card rounded-xl p-3.5 space-y-2">
            <div>
              <div className="flex justify-between text-xs mb-0.5">
                <label htmlFor="density-slider" className="font-medium text-[#d6cbb9]">
                  {options.style === 'particles'
                    ? 'Particle Count'
                    : options.style === 'topo-waves'
                      ? 'Contour Layers'
                      : 'Element Density'}
                </label>
                <span className="font-mono-tech text-[#e5a94e] tabular-nums">
                  {Math.round(options.density * 100)}%
                </span>
              </div>
              <input
                id="density-slider"
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={options.density}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, density: parseFloat(e.target.value) }))
                }
                style={{ '--slider-progress': `${densityPct}%` } as React.CSSProperties}
                className="studio-slider"
              />
            </div>

            {options.style !== 'particles' && (
              <div>
                <div className="flex justify-between text-xs mb-0.5">
                  <label htmlFor="thickness-slider" className="font-medium text-[#d6cbb9]">
                    Stroke Weight
                  </label>
                  <span className="font-mono-tech text-[#e5a94e] tabular-nums">
                    {options.barWidth}px
                  </span>
                </div>
                <input
                  id="thickness-slider"
                  type="range"
                  min={1}
                  max={12}
                  step={1}
                  value={options.barWidth}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, barWidth: parseInt(e.target.value, 10) }))
                  }
                  style={{ '--slider-progress': `${thicknessPct}%` } as React.CSSProperties}
                  className="studio-slider"
                />
              </div>
            )}

            <div>
              <div className="flex justify-between text-xs mb-0.5">
                <label htmlFor="sensitivity-slider" className="font-medium text-[#d6cbb9]">
                  Gain Sensitivity
                </label>
                <span className="font-mono-tech text-[#e5a94e] tabular-nums">
                  {options.sensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                id="sensitivity-slider"
                type="range"
                min={1.0}
                max={5.0}
                step={0.2}
                value={options.sensitivity}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, sensitivity: parseFloat(e.target.value) }))
                }
                style={{ '--slider-progress': `${sensitivityPct}%` } as React.CSSProperties}
                className="studio-slider"
              />
            </div>

            <div className="pt-2 border-t border-[#f3ede2]/10">
              <StudioSwitch
                id="glow-switch"
                label="Phosphor / Bloom Glow"
                checked={options.glowEnabled}
                onChange={(val) => setOptions((prev) => ({ ...prev, glowEnabled: val }))}
              />
            </div>
          </div>

          {/* Curated Warm Studio Palettes */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#d6cbb9]">
              <Palette size={13} className="text-[#e5a94e]" aria-hidden="true" />
              <span>Analog Color Palettes</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {STUDIO_PALETTES.map((palette) => {
                const isSelected =
                  options.primaryColor.toLowerCase() === palette.primary.toLowerCase() &&
                  options.secondaryColor.toLowerCase() === palette.secondary.toLowerCase() &&
                  options.backgroundColor.toLowerCase() === palette.background.toLowerCase();
                return (
                  <button
                    key={palette.name}
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({
                        ...prev,
                        primaryColor: palette.primary,
                        secondaryColor: palette.secondary,
                        backgroundColor: palette.background,
                      }))
                    }
                    className={`tactile-btn min-h-[50px] p-1.5 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'border-[#e5a94e] bg-[#2a231d]'
                        : 'workbench-card hover:bg-[#2a241f]'
                    }`}
                  >
                    <div className="flex w-full h-4 rounded-md overflow-hidden border border-black/30">
                      <div className="flex-1" style={{ backgroundColor: palette.background }} />
                      <div className="flex-1" style={{ backgroundColor: palette.primary }} />
                      <div className="flex-1" style={{ backgroundColor: palette.secondary }} />
                    </div>
                    <span className="text-[10px] text-[#d6cbb9] truncate w-full text-center">
                      {palette.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Swatch Pickers */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <label className="workbench-card rounded-xl p-2 flex flex-col gap-1 cursor-pointer min-h-[48px]">
                <span className="text-[10px] font-mono-tech uppercase text-[#9c8f7e]">Primary</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={options.primaryColor}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, primaryColor: e.target.value }))
                    }
                    className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
                  />
                  <span className="text-[11px] font-mono-tech text-[#d6cbb9] uppercase">
                    {options.primaryColor.slice(1)}
                  </span>
                </div>
              </label>

              <label className="workbench-card rounded-xl p-2 flex flex-col gap-1 cursor-pointer min-h-[48px]">
                <span className="text-[10px] font-mono-tech uppercase text-[#9c8f7e]">Accent</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={options.secondaryColor}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, secondaryColor: e.target.value }))
                    }
                    className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
                  />
                  <span className="text-[11px] font-mono-tech text-[#d6cbb9] uppercase">
                    {options.secondaryColor.slice(1)}
                  </span>
                </div>
              </label>

              <label className="workbench-card rounded-xl p-2 flex flex-col gap-1 cursor-pointer min-h-[48px]">
                <span className="text-[10px] font-mono-tech uppercase text-[#9c8f7e]">Canvas</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={options.backgroundColor}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, backgroundColor: e.target.value }))
                    }
                    className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
                  />
                  <span className="text-[11px] font-mono-tech text-[#d6cbb9] uppercase">
                    {options.backgroundColor.slice(1)}
                  </span>
                </div>
              </label>
            </div>
          </div>
        </section>

        {/* SECTION 04: ARTWORK, TRACK OVERLAY & WATERMARK */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#f3ede2]/10 pb-2">
            <h2 className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-widest text-[#e5a94e]">
              <ImageIcon size={14} aria-hidden="true" />
              <span>04 · Cover Art & Overlay</span>
            </h2>
          </div>

          <div className="workbench-card rounded-xl p-3.5 space-y-4">
            {/* Cover Art (Vinyl label & Track card) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#f3ede2]">
                  Cover Art / Center Label
                </span>
                <span className="text-[10px] font-mono-tech text-[#9c8f7e]">
                  Or drop onto canvas
                </span>
              </div>
              {coverImageFile ? (
                <div className="flex items-center justify-between gap-2 workbench-well rounded-xl px-3 py-2 min-h-[44px]">
                  <span className="text-xs font-medium text-[#e5a94e] truncate">
                    {coverImageFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCoverImageFile(null)}
                    aria-label="Remove cover art"
                    className="tactile-btn min-w-[44px] min-h-[44px] flex items-center justify-center text-[#b4a897] hover:text-[#c94a38] cursor-pointer"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="tactile-btn w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#f3ede2]/15 bg-[#161311] hover:bg-[#221d19] text-xs font-medium text-[#d6cbb9] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload size={14} aria-hidden="true" />
                  <span>Upload Cover Art</span>
                </button>
              )}
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setCoverImageFile(file);
                }}
                className="hidden"
              />

              {coverImageFile && (options.style === 'vinyl-deck' || options.style === 'radial') && (
                <div>
                  <div className="flex justify-between text-[11px] text-[#9c8f7e]">
                    <label htmlFor="cover-opacity-slider">Disc Label Opacity</label>
                    <span className="font-mono-tech">{Math.round(coverOpacity * 100)}%</span>
                  </div>
                  <input
                    id="cover-opacity-slider"
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={coverOpacity}
                    onChange={(e) => setCoverOpacity(parseFloat(e.target.value))}
                    style={{ '--slider-progress': `${((coverOpacity - 0.1) / 0.9) * 100}%` } as React.CSSProperties}
                    className="studio-slider"
                  />
                </div>
              )}
            </div>

            {/* Background Backdrop Image */}
            <div className="space-y-2 border-t border-[#f3ede2]/10 pt-3">
              <span className="text-xs font-semibold text-[#f3ede2] block">
                Backdrop Image
              </span>
              {backgroundImageFile ? (
                <div className="flex items-center justify-between gap-2 workbench-well rounded-xl px-3 py-2 min-h-[44px]">
                  <span className="text-xs font-medium text-[#e5a94e] truncate">
                    {backgroundImageFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setBackgroundImageFile(null)}
                    aria-label="Remove background image"
                    className="tactile-btn min-w-[44px] min-h-[44px] flex items-center justify-center text-[#b4a897] hover:text-[#c94a38] cursor-pointer"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => bgInputRef.current?.click()}
                  className="tactile-btn w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#f3ede2]/15 bg-[#161311] hover:bg-[#221d19] text-xs font-medium text-[#d6cbb9] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload size={14} aria-hidden="true" />
                  <span>Upload Backdrop</span>
                </button>
              )}
              <input
                ref={bgInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setBackgroundImageFile(file);
                }}
                className="hidden"
              />

              {backgroundImageFile && (
                <div className="space-y-1 pt-1">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#9c8f7e]">
                      <label htmlFor="bg-opacity-slider">Backdrop Opacity</label>
                      <span className="font-mono-tech">{Math.round(bgOpacity * 100)}%</span>
                    </div>
                    <input
                      id="bg-opacity-slider"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={bgOpacity}
                      onChange={(e) => setBgOpacity(parseFloat(e.target.value))}
                      style={{ '--slider-progress': `${bgOpacity * 100}%` } as React.CSSProperties}
                      className="studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#9c8f7e]">
                      <label htmlFor="bg-blur-slider">Backdrop Blur</label>
                      <span className="font-mono-tech">{bgBlur}px</span>
                    </div>
                    <input
                      id="bg-blur-slider"
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={bgBlur}
                      onChange={(e) => setBgBlur(parseInt(e.target.value, 10))}
                      style={{ '--slider-progress': `${(bgBlur / 40) * 100}%` } as React.CSSProperties}
                      className="studio-slider"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Track Title & Artist Name Text Overlay */}
            <div className="space-y-3 border-t border-[#f3ede2]/10 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3ede2]">
                <Type size={13} className="text-[#e5a94e]" aria-hidden="true" />
                <span>Track Title & Artist Overlay</span>
              </div>

              <div className="space-y-2">
                <div>
                  <label htmlFor="overlay-title-input" className="block text-[11px] text-[#9c8f7e] mb-1">
                    Track Title
                  </label>
                  <input
                    id="overlay-title-input"
                    type="text"
                    value={trackOverlay.title}
                    onChange={(e) =>
                      setTrackOverlay((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. Midnight Tape Rhodes"
                    className="w-full min-h-[44px] px-3 rounded-xl workbench-well text-sm text-[#f3ede2] placeholder:text-[#6d6255]"
                  />
                </div>

                <div>
                  <label htmlFor="overlay-artist-input" className="block text-[11px] text-[#9c8f7e] mb-1">
                    Artist Name
                  </label>
                  <input
                    id="overlay-artist-input"
                    type="text"
                    value={trackOverlay.artist}
                    onChange={(e) =>
                      setTrackOverlay((prev) => ({ ...prev, artist: e.target.value }))
                    }
                    placeholder="e.g. Electrical Shaheer"
                    className="w-full min-h-[44px] px-3 rounded-xl workbench-well text-sm text-[#f3ede2] placeholder:text-[#6d6255]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] text-[#9c8f7e]">
                  Card Position (or drag handle on canvas)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {OVERLAY_POSITIONS.map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => onSelectOverlayPreset(pos.id)}
                      aria-pressed={trackOverlay.positionPreset === pos.id}
                      className={`tactile-btn min-h-[44px] px-2.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        trackOverlay.positionPreset === pos.id
                          ? 'border-[#e5a94e] bg-[#2a231d] text-[#f3ede2]'
                          : 'border-[#f3ede2]/10 bg-[#161311] text-[#b4a897] hover:text-[#f3ede2]'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>

              <StudioSwitch
                id="show-overlay-switch"
                label="Show Track Info Card"
                checked={trackOverlay.showOverlay}
                onChange={(val) => setTrackOverlay((prev) => ({ ...prev, showOverlay: val }))}
              />

              {coverImageFile && (
                <StudioSwitch
                  id="show-cover-card-switch"
                  label="Include Cover Art in Card"
                  checked={trackOverlay.showCoverInCard}
                  onChange={(val) =>
                    setTrackOverlay((prev) => ({ ...prev, showCoverInCard: val }))
                  }
                />
              )}
            </div>

            {/* Free Togglable Watermark */}
            <div className="border-t border-[#f3ede2]/10 pt-3">
              <StudioSwitch
                id="watermark-switch"
                label={`Corner Stamp ("Made with ${SITE_CONFIG.siteName}")`}
                description="100% free to toggle off anytime — never locked."
                checked={showWatermark}
                onChange={setShowWatermark}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Footer Action Deck: Share Preset + Record Video */}
      <div className="p-4 sm:p-5 border-t border-[#f3ede2]/10 bg-[#161311] space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyPreset}
            className="tactile-btn flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#f3ede2]/15 bg-[#221d19] hover:bg-[#2c2520] text-xs font-semibold text-[#f3ede2] flex items-center justify-center gap-2 cursor-pointer"
          >
            {copyStatus === 'copied' ? (
              <>
                <Check size={15} className="text-[#6ea87a]" aria-hidden="true" />
                <span>Preset Link Copied</span>
              </>
            ) : (
              <>
                <Share2 size={15} className="text-[#e5a94e]" aria-hidden="true" />
                <span>Copy Preset Link</span>
              </>
            )}
          </button>
          <span role="status" className="visually-hidden">
            {copyStatus === 'copied'
              ? 'Preset link copied to clipboard'
              : copyStatus === 'failed'
                ? 'Could not copy preset link'
                : ''}
          </span>
        </div>

        {isRecording ? (
          <button
            type="button"
            onClick={onToggleRecording}
            className="tactile-btn w-full min-h-[48px] px-4 rounded-xl font-semibold text-sm bg-[#c94a38] hover:bg-[#d65745] text-[#f5efe4] flex items-center justify-center gap-2.5 cursor-pointer animate-rec-pulse"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#f5efe4]" aria-hidden="true" />
            <span>Stop & Save Video ({formatTime(recordingElapsed)})</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleRecording}
            disabled={!canRecord}
            className={`tactile-btn w-full min-h-[48px] px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 ${
              canRecord
                ? 'bg-[#d97736] hover:bg-[#e58444] text-[#14110f] shadow-md cursor-pointer'
                : 'bg-[#25201c] text-[#6d6255] border border-[#f3ede2]/8 cursor-not-allowed'
            }`}
          >
            <Video size={17} aria-hidden="true" />
            <span>Export Video Recording</span>
          </button>
        )}
      </div>
    </aside>
  );
};
