/**
 * Stick Fight audio.
 *
 * SFX are synthesized into tiny WAV data URIs at runtime and played through
 * Howler.js. That keeps the game asset-free while still giving us real punch,
 * kick, block, KO, crowd and announcer layers. Background music stays on the
 * Web Audio API so it can loop cheaply.
 */

import type { Howl as HowlType, HowlerGlobal } from "howler";

type AudioContextCtor = typeof AudioContext;

type SoundName =
  | "click"
  | "whoosh"
  | "punch"
  | "kick"
  | "block"
  | "ko"
  | "special"
  | "announce"
  | "crowd"
  | "victory"
  | "defeat";

const SAMPLE_RATE = 22050;

function clampSample(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

function noise(): number {
  return Math.random() * 2 - 1;
}

function envelope(t: number, duration: number, attack = 0.005, release = 0.08): number {
  if (t < 0 || t > duration) return 0;
  const attackGain = Math.min(1, t / Math.max(0.001, attack));
  const releaseGain = Math.min(1, (duration - t) / Math.max(0.001, release));
  return Math.max(0, Math.min(attackGain, releaseGain));
}

function encodeWav(samples: Float32Array): string {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const writeString = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);

  for (let index = 0; index < samples.length; index += 1) {
    const sample = clampSample(samples[index]);
    view.setInt16(44 + index * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }

  let binary = "";
  const chunk = 0x4000;
  for (let index = 0; index < bytes.length; index += chunk) {
    const slice = bytes.subarray(index, index + chunk);
    let part = "";
    for (let offset = 0; offset < slice.length; offset += 1) {
      part += String.fromCharCode(slice[offset]);
    }
    binary += part;
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function render(duration: number, generator: (t: number, index: number) => number): string {
  const length = Math.max(1, Math.floor(duration * SAMPLE_RATE));
  const samples = new Float32Array(length);
  for (let index = 0; index < length; index += 1) {
    samples[index] = generator(index / SAMPLE_RATE, index);
  }
  return encodeWav(samples);
}

function buildSoundBank(): Record<SoundName, string> {
  return {
    click: render(0.07, (t) => Math.sin(2 * Math.PI * 660 * t) * envelope(t, 0.07, 0.002, 0.04) * 0.18),
    whoosh: render(0.22, (t) => {
      const sweep = 220 + t * 1400;
      return (noise() * 0.7 + Math.sin(2 * Math.PI * sweep * t) * 0.3) * envelope(t, 0.22, 0.01, 0.16) * 0.16;
    }),
    punch: render(0.26, (t) => {
      const body = Math.sin(2 * Math.PI * (150 - t * 420) * t) * Math.exp(-t * 24);
      const crack = noise() * Math.exp(-t * 60);
      return (body * 0.8 + crack * 0.55) * envelope(t, 0.26, 0.001, 0.12) * 0.85;
    }),
    kick: render(0.34, (t) => {
      const body = Math.sin(2 * Math.PI * (110 - t * 220) * t) * Math.exp(-t * 15);
      const snap = noise() * Math.exp(-t * 35);
      return (body * 0.9 + snap * 0.5) * envelope(t, 0.34, 0.001, 0.2) * 0.9;
    }),
    block: render(0.24, (t) => {
      const metal = Math.sin(2 * Math.PI * 1180 * t) * 0.45 + Math.sin(2 * Math.PI * 1720 * t) * 0.25;
      const thud = Math.sin(2 * Math.PI * 180 * t) * 0.35;
      return (metal * Math.exp(-t * 20) + thud * Math.exp(-t * 32)) * envelope(t, 0.24, 0.001, 0.1) * 0.7;
    }),
    ko: render(1.1, (t) => {
      const boom = Math.sin(2 * Math.PI * (72 - t * 34) * t) * Math.exp(-t * 2.2);
      const crack = noise() * Math.exp(-t * 9);
      const ring = Math.sin(2 * Math.PI * 440 * t) * Math.exp(-t * 2.8) * 0.2;
      return (boom * 0.9 + crack * 0.4 + ring) * envelope(t, 1.1, 0.001, 0.4) * 0.95;
    }),
    special: render(0.8, (t) => {
      const rise = Math.sin(2 * Math.PI * (160 + t * 900) * t) * 0.4;
      const rumble = Math.sin(2 * Math.PI * (55 + t * 20) * t) * 0.45;
      const air = noise() * 0.25;
      return (rise + rumble + air) * envelope(t, 0.8, 0.01, 0.25) * 0.7;
    }),
    announce: render(0.9, (t) => {
      const hit =
        Math.sin(2 * Math.PI * 220 * t) * Math.exp(-t * 4) * 0.4 +
        Math.sin(2 * Math.PI * 330 * t) * Math.exp(-t * 3) * 0.3 +
        Math.sin(2 * Math.PI * 440 * t) * Math.exp(-t * 2.5) * 0.2;
      const rumble = Math.sin(2 * Math.PI * 55 * t) * Math.exp(-t * 1.8) * 0.45;
      return (hit + rumble) * envelope(t, 0.9, 0.002, 0.3) * 0.8;
    }),
    crowd: render(1.8, (t) => {
      const swell = Math.sin(Math.PI * Math.min(1, t / 1.8));
      return noise() * swell * 0.22 * envelope(t, 1.8, 0.1, 0.5);
    }),
    victory: render(1.1, (t) => {
      const notes = [392, 523.25, 659.25, 783.99];
      const step = Math.min(notes.length - 1, Math.floor(t / 0.2));
      return Math.sin(2 * Math.PI * notes[step] * t) * envelope(t, 1.1, 0.01, 0.2) * 0.35;
    }),
    defeat: render(1.2, (t) => {
      const notes = [196, 164.81, 130.81, 98];
      const step = Math.min(notes.length - 1, Math.floor(t / 0.24));
      return Math.sin(2 * Math.PI * notes[step] * t) * envelope(t, 1.2, 0.01, 0.3) * 0.32;
    }),
  };
}

export class ArenaAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicEnabled = false;
  private howler: HowlerGlobal | null = null;
  private sounds = new Map<SoundName, HowlType>();
  private initPromise: Promise<void> | null = null;

  private getCtor(): AudioContextCtor | null {
    if (typeof window === "undefined") return null;
    return (
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: AudioContextCtor })
        .webkitAudioContext ??
      null
    );
  }

  ensure(): AudioContext | null {
    if (this.context) {
      if (this.context.state === "suspended") void this.context.resume();
      return this.context;
    }

    const Ctor = this.getCtor();
    if (!Ctor) return null;

    try {
      const context = new Ctor();
      const master = context.createGain();
      master.gain.value = 0.42;
      master.connect(context.destination);
      this.context = context;
      this.master = master;
      return context;
    } catch {
      return null;
    }
  }

  private initHowler(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      if (typeof window === "undefined") return;
      try {
        const { Howl, Howler } = await import("howler");
        this.howler = Howler;
        const bank = buildSoundBank();
        (Object.keys(bank) as SoundName[]).forEach((name) => {
          this.sounds.set(
            name,
            new Howl({
              src: [bank[name]],
              format: ["wav"],
              volume: name === "crowd" ? 0.45 : 0.8,
              preload: true,
            }),
          );
        });
      } catch {
        // Howler is optional; the game still works silently.
      }
    })();
    return this.initPromise;
  }

  private play(name: SoundName, volume = 1): void {
    void this.initHowler().then(() => {
      const sound = this.sounds.get(name);
      if (!sound) return;
      sound.volume(volume);
      sound.play();
    });
  }

  click(): void {
    this.play("click", 0.6);
  }

  whoosh(): void {
    this.play("whoosh", 0.8);
  }

  punch(): void {
    this.play("punch", 0.9);
  }

  kick(): void {
    this.play("kick", 0.95);
  }

  block(): void {
    this.play("block", 0.8);
  }

  hit(power = 1): void {
    this.play("punch", Math.min(1, 0.55 + power * 0.25));
  }

  special(): void {
    this.play("special", 1);
  }

  ko(): void {
    this.play("ko", 1);
  }

  crowd(): void {
    this.play("crowd", 0.7);
  }

  announce(): void {
    this.play("announce", 0.9);
    this.crowd();
  }

  victory(): void {
    this.play("victory", 0.9);
    this.crowd();
  }

  defeat(): void {
    this.play("defeat", 0.85);
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    const context = this.ensure();
    if (!context) return;

    if (!this.musicGain && this.master) {
      this.musicGain = context.createGain();
      this.musicGain.gain.value = 0;
      this.musicGain.connect(this.master);
    }

    if (this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(context.currentTime);
      this.musicGain.gain.linearRampToValueAtTime(
        enabled ? 0.09 : 0.0001,
        context.currentTime + 0.35,
      );
    }

    if (enabled) this.startMusicLoop();
    else this.stopMusicLoop();
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || typeof window === "undefined") return;

    const bass = [55, 55, 65.4, 49, 55, 55, 82.4, 65.4];
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.musicGain) return;
      const context = this.ensure();
      if (!context) return;

      const frequency = bass[this.musicStep % bass.length];
      this.musicStep += 1;

      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.55, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.38);
      oscillator.connect(gain);
      gain.connect(this.musicGain);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.42);

      if (this.musicStep % 2 === 0) {
        const high = context.createOscillator();
        const highGain = context.createGain();
        high.type = "sine";
        high.frequency.value = frequency * 8;
        highGain.gain.setValueAtTime(0.1, context.currentTime);
        highGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.1);
        high.connect(highGain);
        highGain.connect(this.musicGain);
        high.start();
        high.stop(context.currentTime + 0.12);
      }
    }, 420);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  dispose(): void {
    this.stopMusicLoop();
    this.sounds.forEach((sound) => sound.unload());
    this.sounds.clear();
    this.howler?.unload?.();
    this.howler = null;
    if (this.context) {
      void this.context.close().catch(() => undefined);
    }
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.initPromise = null;
  }
}
