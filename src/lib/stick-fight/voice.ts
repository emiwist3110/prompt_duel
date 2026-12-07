/**
 * Stick Fight voice layer.
 *
 * Default: the browser's SpeechSynthesis API. It is free, needs no key and
 * starts working as soon as the user interacts with the page.
 *
 * Upgrade path: when ELEVENLABS_API_KEY is present on the server, the client
 * automatically switches to the ElevenLabs proxy at /api/voice. The browser
 * voice remains the fallback if the request fails.
 */

export interface VoiceProfile {
  id: string;
  pitch: number;
  rate: number;
  volume: number;
  hints: string[];
  elevenLabsVoiceId: string;
}

const AI_VOICES: Record<string, VoiceProfile> = {
  grok: {
    id: "grok",
    pitch: 0.7,
    rate: 1.2,
    volume: 1,
    hints: ["daniel", "google uk english male", "male", "en-gb"],
    elevenLabsVoiceId: "pNInz6obpgDQGcFmaJgB",
  },
  claude: {
    id: "claude",
    pitch: 1,
    rate: 0.9,
    volume: 1,
    hints: ["alex", "google us english", "male", "en-us"],
    elevenLabsVoiceId: "onwK4e9ZLuTAKqWW03F9",
  },
  meta: {
    id: "meta",
    pitch: 1,
    rate: 1,
    volume: 1,
    hints: ["samantha", "google us english", "female", "en-us"],
    elevenLabsVoiceId: "EXAVITQu4vr4xnSDxMaL",
  },
  chatgpt: {
    id: "chatgpt",
    pitch: 1.1,
    rate: 1,
    volume: 1,
    hints: ["google us english", "female", "samantha", "en-us"],
    elevenLabsVoiceId: "21m00Tcm4TlvDq8ikWAM",
  },
  deepseek: {
    id: "deepseek",
    pitch: 0.8,
    rate: 0.85,
    volume: 1,
    hints: ["daniel", "google uk english male", "male", "en-gb"],
    elevenLabsVoiceId: "VR6AewLTigWG4xSOukaG",
  },
  qwen: {
    id: "qwen",
    pitch: 1.2,
    rate: 1.3,
    volume: 1,
    hints: ["google us english", "female", "samantha", "en-us"],
    elevenLabsVoiceId: "AZnzlk1XvdvUeBnXmlld",
  },
};

const PLAYER_VOICE: VoiceProfile = {
  id: "player",
  pitch: 1.03,
  rate: 1,
  volume: 1,
  hints: ["google us english", "en-us"],
  elevenLabsVoiceId: "21m00Tcm4TlvDq8ikWAM",
};

const ANNOUNCER_VOICE: VoiceProfile = {
  id: "announcer",
  pitch: 0.62,
  rate: 0.9,
  volume: 1,
  hints: ["daniel", "google uk english male", "male", "en-gb"],
  elevenLabsVoiceId: "pNInz6obpgDQGcFmaJgB",
};

export function opponentVoice(id: string): VoiceProfile {
  return AI_VOICES[id] ?? AI_VOICES.grok;
}

export function playerVoice(): VoiceProfile {
  return PLAYER_VOICE;
}

export function announcerVoice(): VoiceProfile {
  return ANNOUNCER_VOICE;
}

interface SpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
  interrupt?: boolean;
}

type ElevenStatus = "unknown" | "checking" | "available" | "unavailable";

class VoiceEngine {
  private enabled = true;
  private status: ElevenStatus = "unknown";
  private statusPromise: Promise<boolean> | null = null;
  private audio: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private currentToken = 0;

  constructor() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      this.loadVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", () => {
        this.loadVoices();
      });
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.cancel();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  supported(): boolean {
    return (
      typeof window !== "undefined" &&
      ("speechSynthesis" in window || this.status === "available")
    );
  }

  cancel(): void {
    this.currentToken += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.src = "";
      this.audio = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  async speak(text: string, profile: VoiceProfile, options: SpeakOptions = {}): Promise<void> {
    if (!this.enabled) return;
    const clean = text.trim().slice(0, 520);
    if (!clean) return;

    if (options.interrupt !== false) this.cancel();
    const token = this.currentToken;
    options.onStart?.();

    const elevenReady = await this.checkElevenLabs();
    if (token !== this.currentToken) return;

    if (elevenReady) {
      const played = await this.speakElevenLabs(clean, profile, token);
      if (played) {
        options.onEnd?.();
        return;
      }
    }

    if (token !== this.currentToken) return;
    this.speakBrowser(clean, profile, options, token);
  }

  async announce(text: string): Promise<void> {
    await this.speak(text, ANNOUNCER_VOICE, { interrupt: true });
  }

  private loadVoices(): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) this.voices = voices;
  }

  private pickVoice(profile: VoiceProfile): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) this.loadVoices();
    if (this.voices.length === 0) return null;

    const english = this.voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
    const pool = english.length > 0 ? english : this.voices;

    for (const hint of profile.hints) {
      const match = pool.find(
        (voice) =>
          voice.name.toLowerCase().includes(hint) ||
          voice.voiceURI.toLowerCase().includes(hint) ||
          voice.lang.toLowerCase() === hint,
      );
      if (match) return match;
    }
    return pool[0] ?? null;
  }

  private speakBrowser(
    text: string,
    profile: VoiceProfile,
    options: SpeakOptions,
    token: number,
  ): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      options.onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = this.pickVoice(profile);
    if (voice) utterance.voice = voice;
    utterance.pitch = Math.min(2, Math.max(0, profile.pitch));
    utterance.rate = Math.min(2, Math.max(0.5, profile.rate));
    utterance.volume = profile.volume;
    utterance.onend = () => {
      if (token === this.currentToken) options.onEnd?.();
    };
    utterance.onerror = () => {
      if (token === this.currentToken) options.onEnd?.();
    };
    window.speechSynthesis.speak(utterance);
  }

  private async checkElevenLabs(): Promise<boolean> {
    if (this.status === "available") return true;
    if (this.status === "unavailable") return false;
    if (this.statusPromise) return this.statusPromise;

    this.status = "checking";
    this.statusPromise = (async () => {
      try {
        const response = await fetch("/api/voice/status", {
          method: "GET",
          cache: "no-store",
          signal: AbortSignal.timeout(2500),
        });
        const data = (await response.json()) as { available?: boolean };
        this.status = data.available ? "available" : "unavailable";
        return this.status === "available";
      } catch {
        this.status = "unavailable";
        return false;
      } finally {
        this.statusPromise = null;
      }
    })();

    return this.statusPromise;
  }

  private async speakElevenLabs(
    text: string,
    profile: VoiceProfile,
    token: number,
  ): Promise<boolean> {
    try {
      const response = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voiceId: profile.elevenLabsVoiceId,
          style: profile.id,
        }),
        signal: AbortSignal.timeout(12_000),
      });

      if (!response.ok) return false;
      const blob = await response.blob();
      if (blob.size < 800) return false;
      if (token !== this.currentToken) return false;

      this.stopAudio();
      const url = URL.createObjectURL(blob);
      this.objectUrl = url;
      const audio = new Audio(url);
      audio.volume = profile.volume;
      this.audio = audio;
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }

  private stopAudio(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = "";
      this.audio = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }
}

let engine: VoiceEngine | null = null;

export function getVoiceEngine(): VoiceEngine {
  if (!engine) engine = new VoiceEngine();
  return engine;
}
