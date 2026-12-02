/**
 * Procedural Web Audio night-valley ambient soundscape.
 * Starts muted and fades cleanly in/out on toggle, with a low-pass filter
 * controlled by hover transition state (muffles sound on button hover).
 */
export class ValleyAudioStore {
  public isInitialized = false;
  public isMuted = true;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lowpassFilter: BiquadFilterNode | null = null;
  private chimeIntervalId: number | null = null;
  private nodesToClean: AudioNode[] = [];
  private oscillators: OscillatorNode[] = [];
  private noiseSource: AudioBufferSourceNode | null = null;

  public initAudio(): void {
    if (this.isInitialized) return;
    this.isInitialized = true;
    this.isMuted = true;
  }

  private ensureAudioContext(): void {
    if (this.ctx) return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master chain: sources -> lowpassFilter -> masterGain -> destination
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(11000, ctx.currentTime);
    lowpass.Q.setValueAtTime(0.7, ctx.currentTime);
    this.lowpassFilter = lowpass;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.masterGain = masterGain;

    lowpass.connect(masterGain);
    masterGain.connect(ctx.destination);

    // 1. Warm nocturnal harmonic pad (D Dorian / soft suspended chord)
    const freqs = [73.42, 110.0, 146.83, 174.61, 220.0, 261.63]; // D2, A2, D3, F3, A3, C4
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.detune.setValueAtTime((idx - 2.5) * 4.2, ctx.currentTime);

      const voiceFilter = ctx.createBiquadFilter();
      voiceFilter.type = 'lowpass';
      voiceFilter.frequency.setValueAtTime(620 + idx * 80, ctx.currentTime);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(idx < 2 ? 0.08 : 0.045, ctx.currentTime);

      // Slow LFO breathing per voice
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.07 + idx * 0.021, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0.018, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(voiceGain.gain);

      osc.connect(voiceFilter);
      voiceFilter.connect(voiceGain);
      voiceGain.connect(lowpass);

      osc.start();
      lfo.start();
      this.oscillators.push(osc, lfo);
      this.nodesToClean.push(voiceFilter, voiceGain, lfoGain);
    });

    // 2. Soft filtered night breeze (pink-ish noise buffer)
    const bufferLen = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.03;
      b6 = white * 0.115926;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.setValueAtTime(420, ctx.currentTime);
    breezeFilter.Q.setValueAtTime(0.85, ctx.currentTime);

    const breezeGain = ctx.createGain();
    breezeGain.gain.setValueAtTime(0.14, ctx.currentTime);

    noise.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(lowpass);
    noise.start();
    this.noiseSource = noise;
    this.nodesToClean.push(breezeFilter, breezeGain);

    // 3. Occasional delicate nocturnal crystalline chimes
    const pentatonic = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    this.chimeIntervalId = window.setInterval(() => {
      if (!this.ctx || !this.lowpassFilter || this.isMuted || this.ctx.state !== 'running') return;
      if (Math.random() > 0.65) return;

      const now = this.ctx.currentTime;
      const noteFreq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
      const chimeOsc = this.ctx.createOscillator();
      chimeOsc.type = 'sine';
      chimeOsc.frequency.setValueAtTime(noteFreq, now);

      const chimeGain = this.ctx.createGain();
      chimeGain.gain.setValueAtTime(0.0001, now);
      chimeGain.gain.exponentialRampToValueAtTime(0.025, now + 0.15);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

      chimeOsc.connect(chimeGain);
      chimeGain.connect(this.lowpassFilter);
      chimeOsc.start(now);
      chimeOsc.stop(now + 3.5);
    }, 1800);
  }

  public toggleMute(): boolean {
    if (!this.isInitialized) return true;
    this.ensureAudioContext();
    if (!this.ctx || !this.masterGain) return this.isMuted;

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.isMuted = !this.isMuted;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);

    if (this.isMuted) {
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    } else {
      this.masterGain.gain.exponentialRampToValueAtTime(0.28, now + 0.9);
    }

    return this.isMuted;
  }

  public setMuffled(muffled: boolean): void {
    if (!this.ctx || !this.lowpassFilter) return;
    const now = this.ctx.currentTime;
    this.lowpassFilter.frequency.cancelScheduledValues(now);
    this.lowpassFilter.frequency.setValueAtTime(Math.max(this.lowpassFilter.frequency.value, 180), now);
    this.lowpassFilter.frequency.exponentialRampToValueAtTime(
      muffled ? 320 : 11000,
      now + (muffled ? 0.55 : 0.75)
    );
  }

  public dispose(): void {
    if (this.chimeIntervalId !== null) {
      clearInterval(this.chimeIntervalId);
      this.chimeIntervalId = null;
    }
    this.oscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillators
      }
    });
    this.oscillators = [];
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // Ignore
      }
      this.noiseSource = null;
    }
    this.nodesToClean.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // Ignore
      }
    });
    this.nodesToClean = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.lowpassFilter = null;
    this.isInitialized = false;
  }
}

let singletonAudioStore: ValleyAudioStore | null = null;

export function audioStore(): ValleyAudioStore {
  if (!singletonAudioStore) {
    singletonAudioStore = new ValleyAudioStore();
  }
  return singletonAudioStore;
}
