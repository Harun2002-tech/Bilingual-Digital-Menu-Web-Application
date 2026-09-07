function tone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration = 0.15,
  peak = 0.2,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const start = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function getContext(): AudioContext | null {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    return Ctx ? new Ctx() : null;
  } catch {
    return null;
  }
}

export function playRequestSound() {
  const ctx = getContext();
  if (!ctx) return;
  [523.25, 659.25, 783.99].forEach((freq, i) => tone(ctx, freq, i * 0.12));
}

export function playCelebrationSound() {
  const ctx = getContext();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) =>
    tone(ctx, freq, i * 0.14, 0.22, 0.28),
  );
}