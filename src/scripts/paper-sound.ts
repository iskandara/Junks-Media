// Paper rustle made on the fly with Web Audio (no audio file): short bursts of band-passed noise.
// Shared by the receipts on /past/ and the newspaper unfold. Off switch lives in localStorage.
const KEY = 'junks-sound';
export const soundOn = () => localStorage.getItem(KEY) !== 'off';
export const setSound = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

let ctx: AudioContext | undefined;

/** One crinkle per entry: [seconds from now, loudness]. Silent if sound is off or audio is blocked. */
export function rustle(crinkles: [number, number][] = [[0, 0.5], [0.14, 0.35], [0.3, 0.45]], pitch = 3200) {
  if (!soundOn()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const end = Math.max(...crinkles.map(([t]) => t)) + 0.2;
    const len = Math.floor(ctx.sampleRate * end);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.25);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = Object.assign(ctx.createBiquadFilter(), { type: 'bandpass' as BiquadFilterType });
    band.frequency.value = pitch;
    band.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    for (const [t, v] of crinkles) {
      gain.gain.linearRampToValueAtTime(v, now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.02, now + t + 0.12);
    }
    gain.gain.linearRampToValueAtTime(0, now + end - 0.02);
    src.connect(band).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + end);
  } catch {
    /* no audio: stay silent */
  }
}

/** Bigger, lower paper for the newspaper: crinkles timed to its two folds. */
export const newspaperRustle = (folds: number[]) =>
  rustle(folds.flatMap((t) => [[t, 0.55], [t + 0.09, 0.3]] as [number, number][]), 2200);
