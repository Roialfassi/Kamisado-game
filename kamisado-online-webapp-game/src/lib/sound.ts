import { getStoredMuted, setStoredMuted } from './preferences.js';

/**
 * Tiny procedural sound effects via WebAudio - no external audio assets to
 * fetch or license. Each effect is a short synthesized click/thud/chime.
 */

let ctx: AudioContext | null = null;
let muted = getStoredMuted();

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function setMuted(value: boolean): void {
  muted = value;
  setStoredMuted(value);
}

export function isMuted(): boolean {
  return muted;
}

function tone(freq: number, durationMs: number, type: OscillatorType, gainPeak: number, delayMs = 0): void {
  if (muted) return;
  const audio = getCtx();
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const start = audio.currentTime + delayMs / 1000;
  const end = start + durationMs / 1000;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(end + 0.02);
}

/** A short burst of band-passed noise: the "tock" of lacquered wood on wood. */
function knock(freq: number, durationMs: number, gainPeak: number, delayMs = 0, q = 6): void {
  if (muted) return;
  const audio = getCtx();
  if (!audio) return;
  const length = Math.max(1, Math.floor((audio.sampleRate * durationMs) / 1000));
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = audio.createGain();
  const start = audio.currentTime + delayMs / 1000;
  gain.gain.setValueAtTime(gainPeak, start);
  src.connect(filter).connect(gain).connect(audio.destination);
  src.start(start);
}

/** Wooden click as a piece is picked up / hovers a valid tile. */
export function playTick(): void {
  knock(2400, 25, 0.25);
}

/** A tower landing on its square: a woody knock with a little body under it. */
export function playPlace(): void {
  knock(1300, 70, 0.9);
  knock(420, 90, 0.5, 4, 3);
  tone(150, 60, 'sine', 0.12);
}

/** Heavy dual pulse for a Sumo push. */
export function playSumoPush(): void {
  knock(260, 160, 0.9, 0, 2);
  tone(90, 140, 'triangle', 0.22);
  knock(900, 70, 0.7, 110);
}

/** A soft two-note bell when a game starts. */
export function playStart(): void {
  tone(659.25, 320, 'sine', 0.09);
  tone(987.77, 420, 'sine', 0.07, 110);
}

/** Ceremonial chime on round/match victory. */
export function playVictory(): void {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 300, 'sine', 0.1, i * 90));
}

/** Soft blocked/pass notification. */
export function playPass(): void {
  tone(330, 110, 'sine', 0.07);
  tone(247, 160, 'sine', 0.06, 90);
}
