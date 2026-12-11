type AnimalKind = 'dog' | 'cat' | 'chick';

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private isMuted = false;
  private isStarted = false;
  private chimeTimer: number | null = null;
  private animalBuffers = new Map<AnimalKind, AudioBuffer>();
  private animalLoads = new Map<AnimalKind, Promise<AudioBuffer | null>>();
  private activeAnimalSources = new Set<AudioBufferSourceNode>();
  private animalAudio = new Map<AnimalKind, HTMLAudioElement>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startAmbient() {
    this.preloadAnimalAudio();
    if (this.isMuted || this.isStarted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isStarted = true;

    // Soft filtered pink-ish noise simulating a gentle mountain stream
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.25;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.065, ctx.currentTime + 2.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    this.ambientGain = gain;

    // Occasional distant pentatonic breeze note
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    this.chimeTimer = window.setInterval(() => {
      if (this.isMuted || !this.ctx || this.ctx.state !== 'running') return;
      if (Math.random() > 0.45) return;
      const freq = notes[Math.floor(Math.random() * notes.length)];
      this.playTone(freq, 1.4, 'sine', 0.018);
    }, 4200);
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.activeAnimalSources.forEach(source => {
        try { source.stop(); } catch { /* Already stopped. */ }
      });
      this.activeAnimalSources.clear();
      this.animalAudio.forEach(audio => { audio.pause(); audio.currentTime = 0; });
    }
    if (this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(muted ? 0.0001 : 0.065, now, 0.25);
    }
    if (!muted && !this.isStarted) {
      this.startAmbient();
    }
  }

  public getMuted() {
    return this.isMuted;
  }

  private playTone(freq: number, duration: number, type: OscillatorType, volume: number, endFreq?: number) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public preloadAnimalAudio() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    (['dog', 'cat', 'chick'] as const).forEach(kind => { void this.loadAnimalBuffer(kind, ctx); });
  }

  private loadAnimalBuffer(kind: AnimalKind, context = this.ensureContext()) {
    const cached = this.animalBuffers.get(kind);
    if (cached) return Promise.resolve(cached);
    const pending = this.animalLoads.get(kind);
    if (pending) return pending;
    if (!context) return Promise.resolve(null);
    const load = fetch(`/audio/${kind}.mp3`)
      .then(response => {
        if (!response.ok) throw new Error(`Animal audio ${response.status}`);
        return response.arrayBuffer();
      })
      .then(data => context.decodeAudioData(data.slice(0)))
      .then(buffer => {
        this.animalBuffers.set(kind, buffer);
        return buffer;
      })
      .catch(() => null);
    this.animalLoads.set(kind, load);
    return load;
  }

  private playDecodedAnimal(buffer: AudioBuffer) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = .75;
    source.connect(gain);
    gain.connect(ctx.destination);
    this.activeAnimalSources.add(source);
    source.onended = () => {
      this.activeAnimalSources.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start();
  }

  private playAnimalFallback(kind: AnimalKind, fallback: () => void) {
    if (this.isMuted || typeof Audio === 'undefined') return;
    let audio = this.animalAudio.get(kind);
    if (!audio) {
      audio = new Audio(`/audio/${kind}.mp3`);
      audio.preload = 'auto';
      audio.volume = .65;
      this.animalAudio.set(kind, audio);
    }
    audio.currentTime = 0;
    void audio.play().catch(fallback);
  }

  private playAnimal(kind: AnimalKind, fallback: () => void) {
    if (this.isMuted) return;
    const cached = this.animalBuffers.get(kind);
    if (cached) {
      this.playDecodedAnimal(cached);
      return;
    }
    void this.loadAnimalBuffer(kind).then(buffer => {
      if (this.isMuted) return;
      if (buffer) this.playDecodedAnimal(buffer);
      else this.playAnimalFallback(kind, fallback);
    });
  }

  private fallbackDogBark() {
    this.playTone(340, 0.12, 'triangle', 0.14, 190);
    window.setTimeout(() => {
      this.playTone(390, 0.14, 'triangle', 0.15, 210);
    }, 150);
  }

  public playDogBark() { this.playAnimal('dog', () => this.fallbackDogBark()); }

  public playCatMeow() {
    this.playAnimal('cat', () => this.fallbackCatMeow());
  }

  private fallbackCatMeow() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.45);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playChickCluck() {
    this.playAnimal('chick', () => this.fallbackChickCluck());
  }

  public playBubble() {
    if (this.isMuted) return;
    this.playTone(320, 0.085, 'sine', 0.075, 680);
    window.setTimeout(() => {
      this.playTone(420, 0.08, 'sine', 0.068, 860);
    }, 95);
    window.setTimeout(() => {
      this.playTone(540, 0.09, 'sine', 0.06, 1040);
    }, 200);
  }

  private fallbackChickCluck() {
    this.playTone(780, 0.07, 'sine', 0.08, 980);
    window.setTimeout(() => this.playTone(840, 0.08, 'sine', 0.08, 660), 95);
  }

  public playWoodKnock() {
    if (this.isMuted) return;
    [0, 140, 290].forEach((delay) => {
      window.setTimeout(() => {
        this.playTone(185, 0.08, 'triangle', 0.16, 92);
      }, delay);
    });
  }

  public playChime() {
    if (this.isMuted) return;
    this.playTone(659.25, 0.45, 'sine', 0.08);
    window.setTimeout(() => this.playTone(987.77, 0.6, 'sine', 0.07), 110);
  }

  public playStepClick() {
    if (this.isMuted) return;
    this.playTone(420, 0.06, 'sine', 0.035, 320);
  }

  public dispose() {
    this.activeAnimalSources.forEach(source => {
      try { source.stop(); } catch { /* Already stopped. */ }
    });
    this.activeAnimalSources.clear();
    this.animalAudio.forEach(audio => { audio.pause(); audio.currentTime = 0; });
    this.animalAudio.clear();
    this.animalBuffers.clear();
    this.animalLoads.clear();
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
  }
}

export const soundscape = new SoundscapeEngine();
