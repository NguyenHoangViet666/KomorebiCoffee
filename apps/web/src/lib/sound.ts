/**
 * Web Audio API sound synthesizer — zero external audio files.
 * Customer sound effects are muted by default; admin new-order chime is enabled by default.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'sine',
  delaySec = 0,
  freqEnd?: number,
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/** Subtle wooden/ceramic "tách" click when adding an item to the bag. */
export function playAddToCartSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(680, 0.055, 0.07, 'triangle', 0, 290);
  playTone(1240, 0.035, 0.035, 'sine', 0.012, 880);
}

/** Gentle Japanese furin (wind chime) harmonic when opening the fullscreen editorial menu. */
export function playMenuChimeSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(1046.5, 0.55, 0.04, 'sine', 0);
  playTone(1318.5, 0.6, 0.03, 'sine', 0.07);
  playTone(1568.0, 0.75, 0.025, 'sine', 0.14);
}

/** Warm bronze bell resonance when an order or reservation succeeds. */
export function playOrderSuccessBell(enabled: boolean): void {
  if (!enabled) return;
  playTone(528, 0.9, 0.055, 'sine', 0);
  playTone(792, 0.75, 0.03, 'sine', 0.06);
  playTone(1056, 0.65, 0.02, 'triangle', 0.12);
}

/** Crisp two-tone counter alert for new realtime orders / staff calls in Admin. */
export function playAdminAlertSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(659.25, 0.22, 0.09, 'sine', 0);
  playTone(880.0, 0.42, 0.09, 'sine', 0.14);
}

/** Safely vibrate 15ms on supported browsers (no-op on iOS Safari / desktop). */
export function triggerHaptic(durationMs = 15): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Ignore unsupported vibration environments
  }
}
