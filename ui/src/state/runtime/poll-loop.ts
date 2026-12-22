export interface PollLoopOptions {
  pollIntervalMs: number;
  retryBaseMs: number;
  retryMaxMs: number;
}

let options: PollLoopOptions | null = null;
let load: (() => Promise<boolean>) | null = null;
let failedAttempts: (() => number) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let inFlight: Promise<boolean> | null = null;
let running = false;

export function configurePollLoop(
  nextOptions: PollLoopOptions,
  nextLoad: () => Promise<boolean>,
  nextFailedAttempts: () => number,
): void {
  options = nextOptions;
  load = nextLoad;
  failedAttempts = nextFailedAttempts;
}

export function refreshPoll(): Promise<boolean> {
  if (inFlight !== null) return inFlight;
  if (load === null) return Promise.resolve(false);

  inFlight = load().finally(() => {
    inFlight = null;
  });

  return inFlight;
}

export function startPolling(): void {
  if (running) return;

  running = true;
  schedule(0);
}

export function stopPolling(): void {
  running = false;

  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
}

export function retryDelayMs(): number {
  if (options === null || failedAttempts === null) return 0;

  const exponent = Math.max(0, failedAttempts() - 1);
  const delay = options.retryBaseMs * 2 ** exponent;

  return Math.min(options.retryMaxMs, delay);
}

function schedule(delayMs: number): void {
  if (!running) return;

  timer = setTimeout(() => {
    timer = null;
    void tick();
  }, delayMs);
}

async function tick(): Promise<void> {
  const ok = await refreshPoll();

  if (!running || options === null) return;

  schedule(ok ? options.pollIntervalMs : retryDelayMs());
}
