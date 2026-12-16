import type { MotoRarity } from '../types/moto';
import { loadPreferences } from './preferences';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function vibrate(pattern: number | number[]): void {
  const { hapticsEnabled } = loadPreferences();
  if (!hapticsEnabled) return;
  if (typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  delaySec = 0,
  volume = 0.08,
  endFreq?: number
): void {
  const { soundEnabled, soundVolume } = loadPreferences();
  if (!soundEnabled || soundVolume <= 0) return;

  const scaledVolume = volume * (soundVolume / 100) * 1.25;
  if (scaledVolume <= 0.0002) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledVolume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio errors
  }
}

export function triggerButtonHaptic(): void {
  vibrate(12);
}

export function triggerScanFeedback(): void {
  vibrate(25);
  playTone(540, 0.09, 'triangle', 0, 0.07, 880);
  playTone(880, 0.11, 'sine', 0.06, 0.05, 1180);
}

export function triggerFlipFeedback(): void {
  vibrate(14);
  playTone(280, 0.07, 'sine', 0, 0.05, 420);
}

export function triggerPackOpenFeedback(rarity: MotoRarity): void {
  if (rarity === 'Legendaria') {
    vibrate([40, 30, 60, 30, 100]);
    playTone(523.25, 0.16, 'triangle', 0, 0.08);
    playTone(659.25, 0.16, 'triangle', 0.08, 0.08);
    playTone(783.99, 0.2, 'triangle', 0.16, 0.09);
    playTone(1046.5, 0.38, 'sine', 0.25, 0.1);
  } else if (rarity === 'Épica') {
    vibrate([35, 30, 70]);
    playTone(440, 0.14, 'triangle', 0, 0.08);
    playTone(554.37, 0.16, 'triangle', 0.09, 0.08);
    playTone(659.25, 0.28, 'sine', 0.18, 0.09);
  } else {
    vibrate([28, 25, 45]);
    playTone(440, 0.12, 'sine', 0, 0.07);
    playTone(587.33, 0.22, 'sine', 0.09, 0.07);
  }
}

export function triggerLevelUpFeedback(): void {
  vibrate([50, 40, 80, 40, 120]);
  playTone(523.25, 0.14, 'triangle', 0.05, 0.09);
  playTone(659.25, 0.14, 'triangle', 0.16, 0.09);
  playTone(783.99, 0.16, 'triangle', 0.27, 0.09);
  playTone(1046.5, 0.4, 'sine', 0.38, 0.11);
}

export function triggerTestSoundFeedback(): boolean {
  const { soundEnabled, soundVolume } = loadPreferences();
  vibrate([30, 25, 50]);
  if (!soundEnabled || soundVolume <= 0) {
    return false;
  }
  playTone(440, 0.12, 'triangle', 0, 0.08);
  playTone(587.33, 0.14, 'triangle', 0.09, 0.08);
  playTone(783.99, 0.16, 'triangle', 0.18, 0.09);
  playTone(1046.5, 0.32, 'sine', 0.28, 0.1);
  return true;
}
