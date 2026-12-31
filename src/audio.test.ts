import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  SOUND_POOLS,
  __resetAudioForTests,
  playBank,
  playFarkle,
  preloadAdultSounds,
} from './audio';

interface FakeSource {
  buffer: { url: string; duration: number } | null;
  started: boolean;
  stopped: boolean;
  disconnected: boolean;
  onended: (() => void) | null;
  connect: () => void;
  disconnect: () => void;
  start: (when?: number) => void;
  stop: () => void;
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: AudioContextState = 'running';
  currentTime = 0;
  sampleRate = 44100;
  destination = {};
  oscillatorCount = 0;
  bufferSources: FakeSource[] = [];
  decodeCalls: number[] = [];

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  resume() {
    this.state = 'running';
    return Promise.resolve();
  }

  createOscillator() {
    this.oscillatorCount += 1;
    return {
      type: 'sine',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
  }

  createGain() {
    return {
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
  }

  createBiquadFilter() {
    return {
      type: 'lowpass',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      Q: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
    };
  }

  createBuffer(_channels: number, length: number) {
    return {
      getChannelData: () => new Float32Array(length),
    };
  }

  createBufferSource(): FakeSource {
    const src: FakeSource = {
      buffer: null,
      started: false,
      stopped: false,
      disconnected: false,
      onended: null,
      connect: vi.fn(),
      disconnect() {
        this.disconnected = true;
      },
      start() {
        this.started = true;
      },
      stop() {
        this.stopped = true;
      },
    };
    this.bufferSources.push(src);
    return src;
  }

  async decodeAudioData(arr: ArrayBuffer) {
    this.decodeCalls.push(arr.byteLength);
    // Tag buffer with decoded URL byteLength marker written by fake fetch
    const marker = new TextDecoder().decode(new Uint8Array(arr));
    return { url: marker, duration: 2.2 } as unknown as AudioBuffer;
  }
}

function getPlayedVoiceUrls(ctx: FakeAudioContext): string[] {
  return ctx.bufferSources
    .filter((s) => s.buffer && typeof (s.buffer as unknown as { url?: string }).url === 'string')
    .map((s) => (s.buffer as unknown as { url: string }).url);
}

describe('WAV assets in public/sounds', () => {
  const allUrls = Object.values(SOUND_POOLS).flat();

  it('has all 6 clips as valid 44.1kHz mono 16-bit PCM WAV files (> 2.0s)', () => {
    expect(allUrls).toHaveLength(6);
    for (const url of allUrls) {
      const fullPath = resolve(process.cwd(), 'public', url.replace(/^\//, ''));
      expect(existsSync(fullPath), `${url} should exist`).toBe(true);
      const buf = readFileSync(fullPath);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WAVE');
      const audioFormat = buf.readUInt16LE(20);
      const channels = buf.readUInt16LE(22);
      const sampleRate = buf.readUInt32LE(24);
      const bitsPerSample = buf.readUInt16LE(34);
      expect(audioFormat, `${url} should be PCM`).toBe(1);
      expect(channels, `${url} should be mono`).toBe(1);
      expect(sampleRate, `${url} should be 44100 Hz`).toBe(44100);
      expect(bitsPerSample, `${url} should be 16-bit`).toBe(16);

      // Walk chunks to find data chunk size
      let offset = 12;
      let dataBytes = 0;
      while (offset + 8 <= buf.length) {
        const id = buf.subarray(offset, offset + 4).toString('ascii');
        const size = buf.readUInt32LE(offset + 4);
        if (id === 'data') {
          dataBytes = size;
          break;
        }
        offset += 8 + size;
      }
      const durationSec = dataBytes / (sampleRate * channels * (bitsPerSample / 8));
      expect(durationSec, `${url} duration`).toBeGreaterThan(2.0);
    }
  });
});

describe('Adult Mode audio engine', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    FakeAudioContext.instances = [];
    __resetAudioForTests();

    fetchMock = vi.fn(async (url: string) => {
      const encoded = new TextEncoder().encode(url);
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => encoded.buffer.slice(0),
      };
    });

    vi.stubGlobal('window', {
      AudioContext: FakeAudioContext,
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  it('uses only default synth sounds when Adult Mode is OFF', async () => {
    for (let i = 0; i < 10; i++) {
      playBank(true, false, 700, false);
      playBank(true, false, 200, false);
      playFarkle(true, false, false);
    }
    await Promise.resolve();
    const ctx = FakeAudioContext.instances[0];
    expect(fetchMock).not.toHaveBeenCalled();
    expect(getPlayedVoiceUrls(ctx)).toHaveLength(0);
    expect(ctx.oscillatorCount).toBeGreaterThan(0);
  });

  it('never oscillates to synth sounds across 20 calls per category when Adult Mode is ON', async () => {
    await preloadAdultSounds();
    expect(fetchMock).toHaveBeenCalledTimes(6);

    const ctx = FakeAudioContext.instances[0];
    ctx.oscillatorCount = 0;
    fetchMock.mockClear();

    for (let i = 0; i < 20; i++) {
      playFarkle(true, false, true);
    }
    for (let i = 0; i < 20; i++) {
      playBank(true, false, 250, true);
    }
    for (let i = 0; i < 20; i++) {
      playBank(true, false, i === 0 ? 500 : 850, true);
    }

    // Zero synth oscillators, zero extra network fetches
    expect(ctx.oscillatorCount).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();

    const played = getPlayedVoiceUrls(ctx);
    expect(played).toHaveLength(60);

    // Verify clean round-robin rotation in every pool
    expect(played.slice(0, 4)).toEqual([
      '/sounds/farkle/farkle-1.wav',
      '/sounds/farkle/farkle-2.wav',
      '/sounds/farkle/farkle-1.wav',
      '/sounds/farkle/farkle-2.wav',
    ]);
    expect(played.slice(20, 24)).toEqual([
      '/sounds/lessthan500/lessthan500-1.wav',
      '/sounds/lessthan500/lessthan500-2.wav',
      '/sounds/lessthan500/lessthan500-1.wav',
      '/sounds/lessthan500/lessthan500-2.wav',
    ]);
    expect(played.slice(40, 44)).toEqual([
      '/sounds/morethan500/morethan500-1.wav',
      '/sounds/morethan500/morethan500-2.wav',
      '/sounds/morethan500/morethan500-1.wav',
      '/sounds/morethan500/morethan500-2.wav',
    ]);

    // The most recently played clip is still running (not stopped or disconnected prematurely)
    const last = ctx.bufferSources[ctx.bufferSources.length - 1];
    expect(last.started).toBe(true);
    expect(last.stopped).toBe(false);
    expect(last.disconnected).toBe(false);
  });

  it('retries with cache reload on a transient fetch failure instead of playing synth', async () => {
    let attempts = 0;
    fetchMock.mockImplementation(async (url: string) => {
      attempts += 1;
      if (attempts === 1) {
        return { ok: false, status: 503, arrayBuffer: async () => new ArrayBuffer(0) };
      }
      const encoded = new TextEncoder().encode(url);
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => encoded.buffer.slice(0),
      };
    });

    playBank(true, false, 200, true);
    await new Promise((r) => setTimeout(r, 20));

    const ctx = FakeAudioContext.instances[0];
    expect(attempts).toBe(2);
    expect(ctx.oscillatorCount).toBe(0);
    expect(getPlayedVoiceUrls(ctx)).toEqual(['/sounds/lessthan500/lessthan500-1.wav']);
  });

  it('prevents a slower earlier decode from cutting off a newer tap', async () => {
    let resolveFirst!: (val: unknown) => void;
    fetchMock.mockImplementation((url: string) => {
      if (url.includes('lessthan500-1')) {
        return new Promise((resolve) => {
          resolveFirst = resolve;
        });
      }
      const encoded = new TextEncoder().encode(url);
      return Promise.resolve({
        ok: true,
        status: 200,
        arrayBuffer: async () => encoded.buffer.slice(0),
      });
    });

    // Tap 1 (slow decode)
    playBank(true, false, 200, true);
    // Tap 2 (fast decode)
    playBank(true, false, 200, true);
    await new Promise((r) => setTimeout(r, 10));

    const ctx = FakeAudioContext.instances[0];
    expect(getPlayedVoiceUrls(ctx)).toEqual(['/sounds/lessthan500/lessthan500-2.wav']);
    const secondSource = ctx.bufferSources[0];
    expect(secondSource.stopped).toBe(false);

    // Now Tap 1's stale fetch resolves — it MUST NOT stop Tap 2!
    const encodedFirst = new TextEncoder().encode('/sounds/lessthan500/lessthan500-1.wav');
    resolveFirst({
      ok: true,
      status: 200,
      arrayBuffer: async () => encodedFirst.buffer.slice(0),
    });
    await new Promise((r) => setTimeout(r, 10));

    expect(secondSource.stopped).toBe(false);
    expect(getPlayedVoiceUrls(ctx)).toEqual(['/sounds/lessthan500/lessthan500-2.wav']);
  });

  it('stays completely silent when soundEnabled is false', async () => {
    playBank(false, false, 900, true);
    playBank(false, false, 100, true);
    playFarkle(false, false, true);
    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(FakeAudioContext.instances).toHaveLength(0);
  });
});
