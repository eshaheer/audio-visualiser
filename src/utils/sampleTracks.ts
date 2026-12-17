export interface SampleTrackPreset {
  id: 'lofi-rhodes' | 'analog-groove' | 'sub-dub';
  title: string;
  artist: string;
  bpm: number;
  durationSec: number;
  vibe: string;
}

export const SAMPLE_TRACKS: SampleTrackPreset[] = [
  {
    id: 'lofi-rhodes',
    title: 'Midnight Tape Rhodes',
    artist: 'Studio Loop 01',
    bpm: 84,
    durationSec: 11.43,
    vibe: 'Warm keys & vinyl crackle',
  },
  {
    id: 'analog-groove',
    title: 'Walnut Mono Synth',
    artist: 'Studio Loop 02',
    bpm: 108,
    durationSec: 8.89,
    vibe: 'Analog bass & crisp arp',
  },
  {
    id: 'sub-dub',
    title: 'Sub-Horizon Pulse',
    artist: 'Studio Loop 03',
    bpm: 120,
    durationSec: 8.0,
    vibe: 'Deep 50Hz sub & tape delay',
  },
];

/**
 * Encodes an AudioBuffer into a standard 16-bit PCM WAV Blob.
 */
function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true); // Bits per sample
  writeString(36, 'data');
  view.setUint32(40, length, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function createNoiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function triggerKick(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  time: number,
  startFreq = 135,
  endFreq = 42,
  decay = 0.32,
  level = 0.85
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(startFreq, time);
  osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.08);
  osc.frequency.exponentialRampToValueAtTime(32, time + decay);

  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(level, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + decay + 0.02);
}

function triggerSnare(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  time: number,
  level = 0.35
) {
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1900, time);
  filter.Q.setValueAtTime(0.9, time);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(level, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(dest);
  noise.start(time);
  noise.stop(time + 0.18);

  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  body.type = 'triangle';
  body.frequency.setValueAtTime(195, time);
  body.frequency.exponentialRampToValueAtTime(95, time + 0.09);
  bodyGain.gain.setValueAtTime(level * 0.7, time);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
  body.connect(bodyGain);
  bodyGain.connect(dest);
  body.start(time);
  body.stop(time + 0.11);
}

function triggerHat(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  time: number,
  decay = 0.045,
  level = 0.14
) {
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(7200, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(level, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  noise.start(time);
  noise.stop(time + decay + 0.01);
}

function triggerWarmNote(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  freq: number,
  time: number,
  duration: number,
  type: OscillatorType,
  cutoff: number,
  level: number
) {
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);

  sub.type = 'sine';
  sub.frequency.setValueAtTime(freq * 2, time);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.22, time);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff * 1.4, time);
  filter.frequency.exponentialRampToValueAtTime(cutoff * 0.55, time + duration);

  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(level, time + 0.025);
  gain.gain.setValueAtTime(level * 0.85, time + duration * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

  osc.connect(filter);
  sub.connect(subGain);
  subGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(time);
  sub.start(time);
  osc.stop(time + duration + 0.02);
  sub.stop(time + duration + 0.02);
}

/**
 * Generates an offline-rendered WAV File for one of the built-in procedural studio loops.
 * Requires zero network requests and works identically to an uploaded user audio file.
 */
export async function generateSampleTrackFile(presetId: SampleTrackPreset['id']): Promise<{
  file: File;
  preset: SampleTrackPreset;
}> {
  const preset = SAMPLE_TRACKS.find((t) => t.id === presetId) ?? SAMPLE_TRACKS[0];
  const sampleRate = 44100;
  const totalSamples = Math.floor(sampleRate * preset.durationSec);
  const ctx = new OfflineAudioContext(2, totalSamples, sampleRate);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.82, 0);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-12, 0);
  compressor.knee.setValueAtTime(14, 0);
  compressor.ratio.setValueAtTime(4, 0);
  master.connect(compressor);
  compressor.connect(ctx.destination);

  const noiseBuf = createNoiseBuffer(ctx, 0.5);
  const beatDur = 60 / preset.bpm;

  if (preset.id === 'lofi-rhodes') {
    // 4 bars @ 84 BPM (16 beats)
    const chords = [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G6
      [164.81, 196.0, 246.94, 293.66], // Em7
    ];
    const bassRoots = [110.0, 87.31, 98.0, 82.41];

    for (let bar = 0; bar < 4; bar++) {
      const barTime = bar * 4 * beatDur;
      chords[bar].forEach((freq, idx) => {
        triggerWarmNote(ctx, master, freq, barTime + idx * 0.03, beatDur * 3.7, 'triangle', 1200, 0.13);
      });
      triggerWarmNote(ctx, master, bassRoots[bar] / 2, barTime, beatDur * 1.8, 'sine', 400, 0.36);
      triggerWarmNote(ctx, master, bassRoots[bar] / 2, barTime + beatDur * 2.5, beatDur * 1.3, 'sine', 400, 0.28);

      // Boom-bap dusty groove
      triggerKick(ctx, master, barTime, 115, 44, 0.3, 0.72);
      triggerKick(ctx, master, barTime + beatDur * 1.5, 105, 44, 0.22, 0.45);
      triggerKick(ctx, master, barTime + beatDur * 2.25, 115, 44, 0.28, 0.65);

      triggerSnare(ctx, master, noiseBuf, barTime + beatDur, 0.28);
      triggerSnare(ctx, master, noiseBuf, barTime + beatDur * 3, 0.28);

      for (let eighth = 0; eighth < 8; eighth++) {
        const swing = eighth % 2 === 1 ? 0.025 : 0;
        triggerHat(ctx, master, noiseBuf, barTime + eighth * (beatDur / 2) + swing, 0.04, eighth % 2 === 0 ? 0.1 : 0.06);
      }
    }
  } else if (preset.id === 'analog-groove') {
    // 4 bars @ 108 BPM
    const bassSeq = [65.41, 65.41, 77.78, 87.31, 58.27, 58.27, 73.42, 87.31];
    const arpNotes = [261.63, 311.13, 392.0, 466.16, 392.0, 311.13, 349.23, 440.0];

    for (let bar = 0; bar < 4; bar++) {
      const barTime = bar * 4 * beatDur;
      for (let beat = 0; beat < 4; beat++) {
        const t = barTime + beat * beatDur;
        triggerKick(ctx, master, t, 145, 46, 0.28, 0.85);
        if (beat === 1 || beat === 3) {
          triggerSnare(ctx, master, noiseBuf, t, 0.36);
        }
        triggerHat(ctx, master, noiseBuf, t + beatDur * 0.5, 0.065, 0.16);
      }

      for (let step = 0; step < 8; step++) {
        const t = barTime + step * (beatDur / 2);
        const bassFreq = bassSeq[(bar * 2 + Math.floor(step / 4)) % bassSeq.length];
        triggerWarmNote(ctx, master, bassFreq, t, beatDur * 0.42, 'sawtooth', 620, 0.24);
        const arpFreq = arpNotes[(step + bar) % arpNotes.length];
        triggerWarmNote(ctx, master, arpFreq, t, beatDur * 0.36, 'triangle', 2200, 0.12);
      }
    }
  } else {
    // Sub-Horizon Pulse: 4 bars @ 120 BPM (deep sub-bass hits + dub stabs)
    const subNotes = [55.0, 49.0, 43.65, 49.0];
    for (let bar = 0; bar < 4; bar++) {
      const barTime = bar * 4 * beatDur;
      for (let beat = 0; beat < 4; beat++) {
        const t = barTime + beat * beatDur;
        triggerKick(ctx, master, t, 125, 38, 0.38, 0.92);
        if (beat === 0 || beat === 2) {
          triggerWarmNote(ctx, master, subNotes[bar], t + 0.02, beatDur * 1.6, 'sine', 240, 0.48);
        }
        if (beat === 1 || beat === 3) {
          triggerSnare(ctx, master, noiseBuf, t, 0.25);
        }
        for (let subStep = 0; subStep < 4; subStep++) {
          triggerHat(
            ctx,
            master,
            noiseBuf,
            t + subStep * (beatDur / 4),
            subStep === 2 ? 0.08 : 0.03,
            subStep === 2 ? 0.15 : 0.07
          );
        }
      }

      // Dub chord stab with echo repeats
      const stabTime = barTime + beatDur * 0.75;
      const chord = [220.0, 261.63, 329.63];
      for (let echo = 0; echo < 3; echo++) {
        const echoGain = 0.14 * Math.pow(0.52, echo);
        const echoTime = stabTime + echo * beatDur * 0.75;
        if (echoTime < preset.durationSec - 0.1) {
          chord.forEach((f) => {
            triggerWarmNote(ctx, master, f, echoTime, 0.24, 'sawtooth', 1400 - echo * 300, echoGain);
          });
        }
      }
    }
  }

  const rendered = await ctx.startRendering();
  const wavBlob = audioBufferToWavBlob(rendered);
  const safeName = preset.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.wav';
  const file = new File([wavBlob], safeName, { type: 'audio/wav' });
  return { file, preset };
}
