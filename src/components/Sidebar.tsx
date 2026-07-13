import React, { useRef } from 'react';
import { 
  Music, Sliders, Palette, Image as ImageIcon, Video, 
  Trash2, Upload, Sparkles, SlidersHorizontal
} from 'lucide-react';
import type { VisualizerOptions } from '../utils/visualizerDrawers';

interface SidebarProps {
  options: VisualizerOptions;
  setOptions: React.Dispatch<React.SetStateAction<VisualizerOptions>>;
  backgroundImageFile: File | null;
  setBackgroundImageFile: (file: File | null) => void;
  bgOpacity: number;
  setBgOpacity: (val: number) => void;
  bgBlur: number;
  setBgBlur: (val: number) => void;
  logoImageFile: File | null;
  setLogoImageFile: (file: File | null) => void;
  logoOpacity: number;
  setLogoOpacity: (val: number) => void;
  isRecording: boolean;
  onToggleRecording: () => void;
  recordingElapsed: number;
  audioFile: File | null;
  onAudioUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

// Preset color gradients (Primary & Secondary pairs)
const PRESET_SCHEMES = [
  { name: 'Cyberpunk', primary: '#f43f5e', secondary: '#06b6d4' }, // Rose to Cyan
  { name: 'Synthwave', primary: '#ec4899', secondary: '#f97316' }, // Pink to Orange
  { name: 'Royal Ice', primary: '#3b82f6', secondary: '#67e8f9' }, // Blue to Light Cyan
  { name: 'Neon Forest', primary: '#10b981', secondary: '#a855f7' }, // Emerald to Purple
  { name: 'Electric Gold', primary: '#f59e0b', secondary: '#ef4444' }, // Amber to Red
  { name: 'Mono Silver', primary: '#ffffff', secondary: '#6b7280' }, // White to Gray
  { name: 'Acid Lime', primary: '#a3e635', secondary: '#06b6d4' }, // Lime to Teal
  { name: 'Deep Ocean', primary: '#4f46e5', secondary: '#2563eb' }, // Indigo to Blue
  { name: 'Magma Aura', primary: '#991b1b', secondary: '#f43f5e' }, // Crimson to Red
  { name: 'Sakura Pink', primary: '#fdba74', secondary: '#f472b6' }, // Peach to Pink
  { name: 'Cosmic Dust', primary: '#581c87', secondary: '#c084fc' }, // Purple to Lavender
  { name: 'Frozen Flame', primary: '#34d399', secondary: '#38bdf8' }, // Green to Sky Blue
];

export const Sidebar: React.FC<SidebarProps> = ({
  options,
  setOptions,
  backgroundImageFile,
  setBackgroundImageFile,
  bgOpacity,
  setBgOpacity,
  bgBlur,
  setBgBlur,
  logoImageFile,
  setLogoImageFile,
  logoOpacity,
  setLogoOpacity,
  isRecording,
  onToggleRecording,
  recordingElapsed,
  audioFile,
  onAudioUpload
}) => {
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins}:${remainder.toString().padStart(2, '0')}`;
  };

  const handlePresetSelect = (primary: string, secondary: string) => {
    setOptions(prev => ({
      ...prev,
      primaryColor: primary,
      secondaryColor: secondary
    }));
  };

  return (
    <aside className="w-full lg:w-96 h-full flex flex-col glass-panel border-r border-white/10 text-gray-200 overflow-hidden">
      
      {/* Sidebar Header */}
      <div className="p-6 border-b border-white/5 flex items-center gap-3">
        <div className="p-2.5 bg-purple-600/30 border border-purple-500/40 rounded-lg text-purple-400">
          <Sparkles size={20} />
        </div>
        <div>
          <h1 className="font-bold text-lg tracking-wide bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            AETHER VIBES
          </h1>
          <p className="text-xs text-gray-400 font-medium">Developed by Electrical Shaheer</p>
        </div>
      </div>

      {/* Control Panels - Scrollable */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
        
        {/* Section 1: Audio Source */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm tracking-wider uppercase">
            <Music size={16} />
            <span>Audio Source</span>
          </div>

          <div className="relative border-2 border-dashed border-white/10 rounded-xl p-5 text-center hover:border-purple-500/40 transition-colors bg-white/[0.01]">
            <input 
              type="file" 
              accept="audio/*" 
              onChange={onAudioUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Upload className="mx-auto text-gray-400 mb-2.5" size={24} />
            <p className="text-sm font-medium text-gray-300">
              {audioFile ? audioFile.name : 'Upload Audio File'}
            </p>
            <p className="text-xs text-gray-500 mt-1">MP3, WAV, M4A or FLAC</p>
          </div>
        </section>

        {/* Section 2: Visualizer Style */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm tracking-wider uppercase">
            <Sliders size={16} />
            <span>Visualizer Style</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'bars', label: 'Spectrum Bars' },
              { id: 'radial', label: 'Radial Ring' },
              { id: 'waveform', label: 'Oscilloscope' },
              { id: 'particles', label: 'Particle Field' },
              { id: 'jelly', label: 'Liquid Jelly' },
              { id: 'mirrored-bars', label: 'Mirrored Lake' }
            ].map(style => (
              <button
                key={style.id}
                onClick={() => setOptions(prev => ({ ...prev, style: style.id as any }))}
                className={`py-2.5 px-3 rounded-lg text-sm font-medium border transition-all ${
                  options.style === style.id 
                    ? 'bg-purple-600/25 border-purple-500 text-white shadow-[0_0_15px_rgba(147,51,234,0.15)]' 
                    : 'border-white/5 bg-white/[0.02] text-gray-400 hover:bg-white/[0.05] hover:text-gray-200'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>
        </section>

        {/* Section 3: Fine Tuning */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm tracking-wider uppercase">
            <SlidersHorizontal size={16} />
            <span>Visualizer settings</span>
          </div>

          <div className="space-y-4 bg-white/[0.02] border border-white/5 rounded-xl p-4">
            {/* Density / Count Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-gray-400">
                <span>{options.style === 'particles' ? 'Particle Density' : 'Bars Density'}</span>
                <span className="text-white">{Math.round(options.density * 100)}%</span>
              </div>
              <input 
                type="range" 
                min="0.1" 
                max="1.0" 
                step="0.05"
                value={options.density}
                onChange={(e) => setOptions(prev => ({ ...prev, density: parseFloat(e.target.value) }))}
                style={{ '--value-percent': `${((options.density - 0.1) / 0.9) * 100}%` } as React.CSSProperties}
                className="w-full premium-slider"
              />
            </div>

            {/* Thickness / Width Slider */}
            {options.style !== 'particles' && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-medium text-gray-400">
                  <span>Line Thickness</span>
                  <span className="text-white">{options.barWidth}px</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="12" 
                  step="1"
                  value={options.barWidth}
                  onChange={(e) => setOptions(prev => ({ ...prev, barWidth: parseInt(e.target.value) }))}
                  style={{ '--value-percent': `${((options.barWidth - 1) / 11) * 100}%` } as React.CSSProperties}
                  className="w-full premium-slider"
                />
              </div>
            )}

            {/* Sensitivity Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-gray-400">
                <span>Audio Sensitivity</span>
                <span className="text-white">x{options.sensitivity}</span>
              </div>
              <input 
                type="range" 
                min="1.0" 
                max="5.0" 
                step="0.2"
                value={options.sensitivity}
                onChange={(e) => setOptions(prev => ({ ...prev, sensitivity: parseFloat(e.target.value) }))}
                style={{ '--value-percent': `${((options.sensitivity - 1) / 4) * 100}%` } as React.CSSProperties}
                className="w-full premium-slider"
              />
            </div>

            {/* Glow Switch */}
            <div className="flex justify-between items-center pt-2 border-t border-white/5">
              <label className="text-xs font-medium text-gray-400 cursor-pointer" htmlFor="glow-toggle">
                Visual Glow Effects
              </label>
              <button
                id="glow-toggle"
                onClick={() => setOptions(prev => ({ ...prev, glowEnabled: !prev.glowEnabled }))}
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-200 ${
                  options.glowEnabled ? 'bg-purple-600' : 'bg-gray-800'
                }`}
              >
                <div 
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                    options.glowEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Section 4: Palette & Aesthetics */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm tracking-wider uppercase">
            <Palette size={16} />
            <span>Theme Colors</span>
          </div>

          {/* Preset Buttons */}
          <div className="grid grid-cols-3 gap-2">
            {PRESET_SCHEMES.map(preset => (
              <button
                key={preset.name}
                onClick={() => handlePresetSelect(preset.primary, preset.secondary)}
                className="p-1.5 rounded-lg border border-white/5 bg-white/[0.02] flex flex-col items-center gap-1.5 hover:bg-white/[0.05] transition-colors group cursor-pointer"
              >
                <div className="flex w-full h-4 rounded-md overflow-hidden">
                  <div className="flex-1" style={{ backgroundColor: preset.primary }} />
                  <div className="flex-1" style={{ backgroundColor: preset.secondary }} />
                </div>
                <span className="text-[10px] text-gray-400 group-hover:text-gray-200">
                  {preset.name}
                </span>
              </button>
            ))}
          </div>

          {/* Custom Pickers */}
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="space-y-1">
              <span className="text-[10px] text-gray-400 block font-medium">Primary</span>
              <div className="flex items-center gap-1.5 bg-white/[0.02] border border-white/5 rounded-lg p-1.5">
                <input 
                  type="color" 
                  value={options.primaryColor}
                  onChange={(e) => setOptions(prev => ({ ...prev, primaryColor: e.target.value }))}
                  className="w-6 h-6 border-0 bg-transparent rounded cursor-pointer"
                />
                <span className="text-[10px] text-gray-400 uppercase font-mono">{options.primaryColor.slice(1,5)}</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-gray-400 block font-medium">Secondary</span>
              <div className="flex items-center gap-1.5 bg-white/[0.02] border border-white/5 rounded-lg p-1.5">
                <input 
                  type="color" 
                  value={options.secondaryColor}
                  onChange={(e) => setOptions(prev => ({ ...prev, secondaryColor: e.target.value }))}
                  className="w-6 h-6 border-0 bg-transparent rounded cursor-pointer"
                />
                <span className="text-[10px] text-gray-400 uppercase font-mono">{options.secondaryColor.slice(1,5)}</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-gray-400 block font-medium">Background</span>
              <div className="flex items-center gap-1.5 bg-white/[0.02] border border-white/5 rounded-lg p-1.5">
                <input 
                  type="color" 
                  value={options.backgroundColor}
                  onChange={(e) => setOptions(prev => ({ ...prev, backgroundColor: e.target.value }))}
                  className="w-6 h-6 border-0 bg-transparent rounded cursor-pointer"
                />
                <span className="text-[10px] text-gray-400 uppercase font-mono">{options.backgroundColor.slice(1,5)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Overlays & Branding */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm tracking-wider uppercase">
            <ImageIcon size={16} />
            <span>Overlays & Branding</span>
          </div>

          <div className="space-y-4 bg-white/[0.02] border border-white/5 rounded-xl p-4">
            
            {/* Background Artwork */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-gray-300 block">Background Image</span>
              <div className="flex items-center gap-2">
                {backgroundImageFile ? (
                  <div className="flex-1 flex items-center justify-between bg-purple-600/10 border border-purple-500/20 rounded-lg py-1.5 px-3">
                    <span className="text-xs font-medium text-purple-300 truncate max-w-[150px]">
                      {backgroundImageFile.name}
                    </span>
                    <button 
                      onClick={() => setBackgroundImageFile(null)}
                      className="text-gray-400 hover:text-red-400 p-1 cursor-pointer"
                      title="Remove background"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => bgInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-2 py-2 px-3 border border-white/10 hover:border-purple-500/30 rounded-lg text-xs bg-white/[0.01] hover:bg-white/[0.03] transition-colors cursor-pointer text-gray-300"
                  >
                    <Upload size={14} />
                    <span>Upload Image</span>
                  </button>
                )}
                <input 
                  type="file" 
                  ref={bgInputRef} 
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setBackgroundImageFile(file);
                  }}
                  className="hidden" 
                />
              </div>

              {backgroundImageFile && (
                <div className="space-y-3 pt-2">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>Opacity</span>
                      <span>{Math.round(bgOpacity * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.05"
                      value={bgOpacity}
                      onChange={(e) => setBgOpacity(parseFloat(e.target.value))}
                      style={{ '--value-percent': `${bgOpacity * 100}%` } as React.CSSProperties}
                      className="w-full premium-slider"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>Blur Intensity</span>
                      <span>{bgBlur}px</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="40" 
                      step="1"
                      value={bgBlur}
                      onChange={(e) => setBgBlur(parseInt(e.target.value))}
                      style={{ '--value-percent': `${(bgBlur / 40) * 100}%` } as React.CSSProperties}
                      className="w-full premium-slider"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Circular center logo - only available or relevant for circular mode */}
            {options.style === 'radial' && (
              <div className="space-y-2 border-t border-white/5 pt-3">
                <span className="text-xs font-semibold text-gray-300 block">Center Logo / Album Art</span>
                <div className="flex items-center gap-2">
                  {logoImageFile ? (
                    <div className="flex-1 flex items-center justify-between bg-purple-600/10 border border-purple-500/20 rounded-lg py-1.5 px-3">
                      <span className="text-xs font-medium text-purple-300 truncate max-w-[150px]">
                        {logoImageFile.name}
                      </span>
                      <button 
                        onClick={() => setLogoImageFile(null)}
                        className="text-gray-400 hover:text-red-400 p-1 cursor-pointer"
                        title="Remove logo"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => logoInputRef.current?.click()}
                      className="flex-1 flex items-center justify-center gap-2 py-2 px-3 border border-white/10 hover:border-purple-500/30 rounded-lg text-xs bg-white/[0.01] hover:bg-white/[0.03] transition-colors cursor-pointer text-gray-300"
                    >
                      <Upload size={14} />
                      <span>Upload Logo</span>
                    </button>
                  )}
                  <input 
                    type="file" 
                    ref={logoInputRef} 
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setLogoImageFile(file);
                    }}
                    className="hidden" 
                  />
                </div>

                {logoImageFile && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>Logo Opacity</span>
                      <span>{Math.round(logoOpacity * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0.1" 
                      max="1.0" 
                      step="0.05"
                      value={logoOpacity}
                      onChange={(e) => setLogoOpacity(parseFloat(e.target.value))}
                      style={{ '--value-percent': `${((logoOpacity - 0.1) / 0.9) * 100}%` } as React.CSSProperties}
                      className="w-full premium-slider"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Developer Branding Footer Card */}
        <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01] flex items-center justify-between text-xs text-gray-500 font-medium mt-6">
          <span>Developed by</span>
          <span className="text-purple-400 font-semibold tracking-wider hover:text-purple-300 transition-colors">
            Electrical Shaheer
          </span>
        </div>

      </div>

      {/* Sidebar Footer - Export Panel */}
      <div className="p-6 border-t border-white/5 bg-black/40">
        <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm tracking-wider uppercase mb-3">
          <Video size={16} />
          <span>Export Recording</span>
        </div>

        {isRecording ? (
          <button
            onClick={onToggleRecording}
            className="w-full py-3 px-4 rounded-xl font-semibold bg-red-600 hover:bg-red-500 active:bg-red-700 text-white flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(220,38,38,0.2)] animate-pulse-record cursor-pointer transition-all duration-200"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-white" />
            <span>Stop Recording ({formatTime(recordingElapsed)})</span>
          </button>
        ) : (
          <button
            onClick={onToggleRecording}
            disabled={!audioFile}
            className={`w-full py-3 px-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all duration-200 ${
              audioFile 
                ? 'bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white shadow-[0_0_20px_rgba(147,51,234,0.2)] cursor-pointer' 
                : 'bg-gray-800 text-gray-500 cursor-not-allowed border border-white/5'
            }`}
          >
            <Video size={16} />
            <span>Export to Video file</span>
          </button>
        )}
      </div>

    </aside>
  );
};
