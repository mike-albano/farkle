let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  options: { type?: OscillatorType; gain?: number; endFreq?: number; delay?: number } = {}
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + (options.delay ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = options.type ?? 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  if (options.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, options.endFreq), now + duration);
  }
  const peak = options.gain ?? 0.08;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function vibrate(pattern: number | number[], enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported platforms (e.g. iOS Safari)
  }
}

export function playTap(soundEnabled: boolean, hapticsEnabled: boolean): void {
  vibrate(10, hapticsEnabled);
  if (!soundEnabled) return;
  playTone(520, 0.045, { type: 'triangle', gain: 0.045, endFreq: 380 });
}

const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

export function playComboAdd(
  soundEnabled: boolean,
  hapticsEnabled: boolean,
  stackIndex = 0
): void {
  vibrate(15, hapticsEnabled);
  if (!soundEnabled) return;
  const freq = COMBO_SCALE[Math.min(Math.max(0, stackIndex), COMBO_SCALE.length - 1)];
  playTone(freq, 0.085, { type: 'triangle', gain: 0.065, endFreq: freq * 1.12 });
}

export function playHotDice(soundEnabled: boolean, hapticsEnabled: boolean): void {
  vibrate([20, 30, 20, 30], hapticsEnabled);
  if (!soundEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, idx === notes.length - 1 ? 0.28 : 0.11, {
      type: 'triangle',
      gain: 0.075,
      delay: idx * 0.055,
    });
  });
  playCashRegisterBell(ctx, t + 0.18, 2093.0, 0.42, 0.045);
}

function playCashRegisterBell(
  ctx: AudioContext,
  startTime: number,
  freq: number,
  duration: number,
  gainPeak: number
): void {
  const partials = [
    { ratio: 1, gain: 1 },
    { ratio: 2.01, gain: 0.45 },
    { ratio: 3.12, gain: 0.25 },
  ];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * p.ratio, startTime);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gainPeak * p.gain, startTime + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration / Math.sqrt(p.ratio));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }
}

function playNoiseBurst(
  ctx: AudioContext,
  startTime: number,
  duration: number,
  options: { freq: number; q: number; gain: number; decayFactor?: number }
): void {
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const decay = options.decayFactor ?? 0.28;
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * decay));
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(options.freq, startTime);
  filter.Q.setValueAtTime(options.q, startTime);

  const g = ctx.createGain();
  g.gain.setValueAtTime(options.gain, startTime);
  g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  source.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  source.start(startTime);
}

function playRegisterClink(ctx: AudioContext, startTime: number): void {
  playNoiseBurst(ctx, startTime, 0.045, { freq: 3600, q: 2.5, gain: 0.14 });
}

function playBankBigSynth(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  // Mechanical drawer "ka-chunk" slide + crisp vintage register bells
  playNoiseBurst(ctx, t, 0.065, { freq: 950, q: 1.4, gain: 0.11, decayFactor: 0.35 });
  playRegisterClink(ctx, t + 0.03);
  playCashRegisterBell(ctx, t + 0.055, 1318.51, 0.3, 0.08); // E6 ("Cha-")
  playRegisterClink(ctx, t + 0.145);
  playCashRegisterBell(ctx, t + 0.16, 2093.0, 0.68, 0.095); // C7 ("-Ching!")
  playCashRegisterBell(ctx, t + 0.17, 2637.02, 0.58, 0.048); // E7 sparkle
}

function playBankJackpotSynth(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  // Slot-machine coin cascade: ascending chime + rapid metallic coin clinks
  const arp = [783.99, 987.77, 1174.66, 1567.98];
  arp.forEach((n, idx) => {
    playCashRegisterBell(ctx, t + idx * 0.055, n, 0.34, 0.068);
  });
  const coinTimes = [0.16, 0.23, 0.29, 0.36, 0.44, 0.51];
  const coinFreqs = [3200, 3900, 3500, 4200, 3700, 4500];
  coinTimes.forEach((dt, i) => {
    playNoiseBurst(ctx, t + dt, 0.04, { freq: coinFreqs[i], q: 4.0, gain: 0.11, decayFactor: 0.22 });
  });
}

function playBankMonsterSynth(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  // Upbeat game-show brass sting + shimmering bells (2,000+ pts!)
  playBrassNote(ctx, 261.63, t, 0.12, { gain: 0.065 }); // C4
  playBrassNote(ctx, 329.63, t + 0.11, 0.12, { gain: 0.07 }); // E4
  playBrassNote(ctx, 392.0, t + 0.22, 0.14, { gain: 0.075 }); // G4
  playBrassNote(ctx, 523.25, t + 0.35, 0.52, { gain: 0.085 }); // C5!
  playCashRegisterBell(ctx, t + 0.35, 1046.5, 0.65, 0.07);
  playCashRegisterBell(ctx, t + 0.39, 1567.98, 0.6, 0.055);
  playCashRegisterBell(ctx, t + 0.44, 2093.0, 0.72, 0.065);
}

function playBankSmallSynth(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  // Polite, subtle golf clap burst (under 500 pts)
  const clapOffsets = [0, 0.11, 0.21, 0.33, 0.44, 0.56];
  const clapFreqs = [1350, 1650, 1480, 1800, 1400, 1600];
  const clapGains = [0.09, 0.11, 0.085, 0.105, 0.08, 0.06];
  clapOffsets.forEach((dt, i) => {
    playNoiseBurst(ctx, t + dt, 0.055, {
      freq: clapFreqs[i],
      q: 1.8,
      gain: clapGains[i],
      decayFactor: 0.24,
    });
  });
}

export const SOUND_POOLS = {
  farkle: ['/sounds/farkle/farkle-1.wav', '/sounds/farkle/farkle-2.wav'],
  lessthan500: ['/sounds/lessthan500/lessthan500-1.wav', '/sounds/lessthan500/lessthan500-2.wav'],
  morethan500: ['/sounds/morethan500/morethan500-1.wav', '/sounds/morethan500/morethan500-2.wav'],
} as const;

export type SoundPoolKey = keyof typeof SOUND_POOLS;

const poolIndices: Record<SoundPoolKey, number> = {
  farkle: 0,
  lessthan500: 0,
  morethan500: 0,
};

const bufferCache = new Map<string, AudioBuffer>();
const pendingDecodes = new Map<string, Promise<AudioBuffer>>();
// Retain strong references to playing AudioBufferSourceNodes so browsers never GC mid-clip
const activeVoiceSources = new Set<AudioBufferSourceNode>();
let activeVoiceSource: AudioBufferSourceNode | null = null;
let voiceRequestToken = 0;

function stopActiveVoice(): void {
  if (activeVoiceSource) {
    const prev = activeVoiceSource;
    activeVoiceSource = null;
    try {
      prev.stop();
    } catch {
      // Ignore if already ended
    }
    try {
      prev.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    activeVoiceSources.delete(prev);
  }
}

async function fetchAndDecode(
  ctx: AudioContext,
  src: string,
  cacheMode?: RequestCache
): Promise<AudioBuffer> {
  const res = await fetch(src, cacheMode ? { cache: cacheMode } : undefined);
  if (!res.ok) throw new Error(`Failed to fetch ${src}: HTTP ${res.status}`);
  const arr = await res.arrayBuffer();
  // Copy buffer because some Safari/WebKit versions detach the passed ArrayBuffer
  const copy = arr.slice(0);
  return await ctx.decodeAudioData(copy);
}

async function loadAudioBuffer(ctx: AudioContext, src: string): Promise<AudioBuffer> {
  const cached = bufferCache.get(src);
  if (cached) return cached;

  const inflight = pendingDecodes.get(src);
  if (inflight) return inflight;

  const promise = fetchAndDecode(ctx, src)
    .catch(() => fetchAndDecode(ctx, src, 'reload'))
    .then((buf) => {
      bufferCache.set(src, buf);
      pendingDecodes.delete(src);
      return buf;
    })
    .catch((err) => {
      pendingDecodes.delete(src);
      throw err;
    });

  pendingDecodes.set(src, promise);
  return promise;
}

function playBuffer(ctx: AudioContext, buffer: AudioBuffer): void {
  stopActiveVoice();
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  activeVoiceSources.add(source);
  activeVoiceSource = source;
  source.onended = () => {
    activeVoiceSources.delete(source);
    if (activeVoiceSource === source) {
      activeVoiceSource = null;
    }
    try {
      source.disconnect();
    } catch {
      // Ignore
    }
  };
  source.start(0);
}

export function preloadAdultSounds(): Promise<void> {
  const ctx = getCtx();
  if (!ctx) return Promise.resolve();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  const allUrls = Object.values(SOUND_POOLS).flat();
  return Promise.allSettled(allUrls.map((url) => loadAudioBuffer(ctx, url))).then(() => undefined);
}

function playRotatingClip(poolKey: SoundPoolKey, onFallback: () => void): void {
  const ctx = getCtx();
  if (!ctx) {
    onFallback();
    return;
  }

  const token = ++voiceRequestToken;
  const pool = SOUND_POOLS[poolKey];
  const idx = poolIndices[poolKey] % pool.length;
  poolIndices[poolKey] = (idx + 1) % pool.length;
  const src = pool[idx];

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const cached = bufferCache.get(src);
  if (cached) {
    playBuffer(ctx, cached);
    return;
  }

  loadAudioBuffer(ctx, src)
    .then((buf) => {
      // Guard against an older slow decode interrupting a newer tap's audio
      if (token !== voiceRequestToken) return;
      playBuffer(ctx, buf);
    })
    .catch(() => {
      if (token !== voiceRequestToken) return;
      onFallback();
    });
}

function playFarkleSynth(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  playBrassNote(ctx, 293.66, t, 0.25, { endFreq: 287, gain: 0.085 });
  playBrassNote(ctx, 277.18, t + 0.28, 0.25, { endFreq: 270, gain: 0.085 });
  playBrassNote(ctx, 261.63, t + 0.56, 0.25, { endFreq: 254, gain: 0.09 });
  playBrassNote(ctx, 246.94, t + 0.84, 0.78, { endFreq: 215, gain: 0.1, vibrato: true });
}

export function playBank(
  soundEnabled: boolean,
  hapticsEnabled: boolean,
  points = 500,
  adultMode = false
): void {
  if (points >= 500) {
    vibrate(points >= 2000 ? [25, 35, 25, 35, 60] : [20, 35, 35], hapticsEnabled);
    if (!soundEnabled) return;
    const synthFallback =
      points >= 2000
        ? playBankMonsterSynth
        : points >= 1000
          ? playBankJackpotSynth
          : playBankBigSynth;
    if (adultMode) {
      playRotatingClip('morethan500', synthFallback);
    } else {
      synthFallback();
    }
  } else {
    vibrate(18, hapticsEnabled);
    if (!soundEnabled) return;
    if (adultMode) {
      playRotatingClip('lessthan500', playBankSmallSynth);
    } else {
      playBankSmallSynth();
    }
  }
}

function playBrassNote(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  options: { endFreq?: number; gain?: number; vibrato?: boolean } = {}
): void {
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  sub.type = 'triangle';
  osc.frequency.setValueAtTime(freq, startTime);
  sub.frequency.setValueAtTime(freq / 2, startTime);

  if (options.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(options.endFreq, startTime + duration);
    sub.frequency.exponentialRampToValueAtTime(options.endFreq / 2, startTime + duration);
  }

  if (options.vibrato) {
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.8, startTime);
    lfoGain.gain.setValueAtTime(4.5, startTime);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(startTime + 0.08);
    lfo.stop(startTime + duration + 0.05);
  }

  filter.type = 'lowpass';
  filter.Q.setValueAtTime(3.2, startTime);
  filter.frequency.setValueAtTime(340, startTime);
  filter.frequency.exponentialRampToValueAtTime(1150, startTime + 0.055);
  filter.frequency.exponentialRampToValueAtTime(460, startTime + duration);

  const peak = options.gain ?? 0.09;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.035);
  gain.gain.setValueAtTime(peak * 0.85, startTime + duration * 0.72);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(filter);
  sub.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  sub.start(startTime);
  osc.stop(startTime + duration + 0.03);
  sub.stop(startTime + duration + 0.03);
}

export function playFarkle(
  soundEnabled: boolean,
  hapticsEnabled: boolean,
  adultMode = false
): void {
  vibrate([60, 40, 60, 40, 140], hapticsEnabled);
  if (!soundEnabled) return;
  if (adultMode) {
    playRotatingClip('farkle', playFarkleSynth);
  } else {
    playFarkleSynth();
  }
}

export function playVictory(soundEnabled: boolean, hapticsEnabled: boolean): void {
  vibrate([30, 40, 30, 40, 80], hapticsEnabled);
  if (!soundEnabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, idx === notes.length - 1 ? 0.5 : 0.16, {
      type: 'triangle',
      gain: 0.08,
      delay: idx * 0.09,
    });
  });
}

// Test helper — resets internal caches and rotation counters cleanly
export function __resetAudioForTests(): void {
  stopActiveVoice();
  activeVoiceSources.clear();
  bufferCache.clear();
  pendingDecodes.clear();
  poolIndices.farkle = 0;
  poolIndices.lessthan500 = 0;
  poolIndices.morethan500 = 0;
  voiceRequestToken = 0;
  audioCtx = null;
}
