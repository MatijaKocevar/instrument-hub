export type FrameCallback = (now: number, deltaMs: number) => void;

const callbacks = new Set<FrameCallback>();
let frame = 0;
let previous = 0;

function tick(now: number): void {
  const delta =
    previous === 0 ? 16.6667 : Math.min(100, Math.max(0, now - previous));

  previous = now;

  for (const callback of callbacks) callback(now, delta);

  if (callbacks.size > 0) {
    frame = requestAnimationFrame(tick);
  } else {
    frame = 0;
    previous = 0;
  }
}

export function subscribeFrame(callback: FrameCallback): () => void {
  callbacks.add(callback);

  if (frame === 0) {
    previous = 0;
    frame = requestAnimationFrame(tick);
  }

  return () => {
    callbacks.delete(callback);
  };
}
