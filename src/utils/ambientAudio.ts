import type { AmbientSoundKey } from '../types';

/**
 * 100% Offline Procedural Web Audio Soundscape Engine.
 * Synthesizes gentle rain, deep brown noise, or Nordic breeze in real time
 * without network requests or audio files — ideal for Prayer, Reading, and Focus Lock.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private lfoNode: OscillatorNode | null = null;
  private currentSound: AmbientSoundKey = 'none';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stop(): void {
    try {
      this.sourceNode?.stop();
      this.sourceNode?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.lfoNode?.stop();
      this.lfoNode?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.masterGain?.disconnect();
    } catch {
      // ignore
    }
    this.sourceNode = null;
    this.lfoNode = null;
    this.masterGain = null;
    this.currentSound = 'none';
  }

  public setVolume(nextVol: number): void {
    this.volume = Math.max(0.05, Math.min(1, nextVol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.42,
        this.ctx.currentTime,
        0.15
      );
    }
  }

  public getCurrent(): AmbientSoundKey {
    return this.currentSound;
  }

  public play(sound: AmbientSoundKey, volume?: number): void {
    if (typeof volume === 'number') {
      this.volume = Math.max(0.05, Math.min(1, volume));
    }
    this.stop();
    if (sound === 'none') return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleRate = ctx.sampleRate;
    const durationSec = 5;
    const bufferSize = sampleRate * durationSec;
    const buffer = ctx.createBuffer(2, bufferSize, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (sound === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.022 * white) / 1.022;
          lastOut = data[i];
          data[i] *= 3.2;
        }
      } else if (sound === 'rain') {
        // Pink-ish noise with subtle soft rain texture
        let b0 = 0,
          b1 = 0,
          b2 = 0,
          b3 = 0,
          b4 = 0,
          b5 = 0,
          b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
          // Occasional tiny gentle raindrop sparkle
          const drop = Math.random() > 0.9996 ? (Math.random() - 0.5) * 0.14 : 0;
          data[i] = pink + drop;
        }
      } else {
        // Nordic wind: smoothed brown-pink base
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.035 * white) / 1.035;
          data[i] = lastOut * 2.4;
        }
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (sound === 'brown') {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
    } else if (sound === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1050;
      filter.Q.value = 0.45;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      filter.Q.value = 1.4;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.12; // slow calm Nordic gust every ~8 sec
      lfoGain.gain.value = 210;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.lfoNode = lfo;
    }

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(
      this.volume * 0.42,
      ctx.currentTime + 0.6
    );

    src.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);
    src.start();

    this.sourceNode = src;
    this.masterGain = master;
    this.currentSound = sound;
  }
}

export const ambientAudio = new AmbientAudioEngine();

export const AMBIENT_SOUND_LABELS: Record<AmbientSoundKey, string> = {
  none: 'Silencio',
  rain: 'Lluvia suave',
  brown: 'Ruido foco',
  wind: 'Brisa nórdica',
};
