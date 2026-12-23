/**
 * Drift-resistant Pomodoro countdown ticker backed by a Web Worker (when supported)
 * with an automatic timestamp-anchored setInterval fallback for test/SSR environments.
 */
export interface CountdownTicker {
  start: (remainingSeconds: number) => void;
  stop: () => void;
  syncNow: () => void;
  dispose: () => void;
}

type TickCallback = (remainingSeconds: number) => void;

const WORKER_SCRIPT = `
let timerId = null;
let endTimeMs = null;

function emitRemaining() {
  if (endTimeMs === null) return;
  const remaining = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
  self.postMessage({ type: 'tick', remaining });
  if (remaining <= 0 && timerId !== null) {
    clearInterval(timerId);
    timerId = null;
    endTimeMs = null;
  }
}

self.onmessage = function (e) {
  const data = e.data || {};
  if (data.type === 'start') {
    if (timerId !== null) clearInterval(timerId);
    endTimeMs = data.endTimeMs;
    timerId = setInterval(emitRemaining, 250);
  } else if (data.type === 'sync') {
    emitRemaining();
  } else if (data.type === 'stop') {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    endTimeMs = null;
  }
};
`;

const canUseWebWorker = (): boolean => {
  return (
    typeof window !== 'undefined' &&
    typeof Worker !== 'undefined' &&
    typeof Blob !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  );
};

export function createCountdownTicker(onTick: TickCallback): CountdownTicker {
  let worker: Worker | null = null;
  let workerUrl: string | null = null;
  let intervalId: ReturnType<typeof setInterval> | null = null;
  let endTimeMs: number | null = null;
  let lastEmitted: number | null = null;

  const deliver = (remaining: number) => {
    if (remaining !== lastEmitted) {
      lastEmitted = remaining;
      onTick(remaining);
    }
  };

  const clearFallback = () => {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };

  const initWorker = (): Worker | null => {
    if (worker) return worker;
    if (!canUseWebWorker()) return null;

    try {
      const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
      workerUrl = URL.createObjectURL(blob);
      const instance = new Worker(workerUrl);
      instance.onmessage = (event: MessageEvent<{ type?: string; remaining?: number }>) => {
        if (event.data?.type === 'tick' && typeof event.data.remaining === 'number') {
          deliver(event.data.remaining);
          if (event.data.remaining <= 0) {
            endTimeMs = null;
          }
        }
      };
      instance.onerror = () => {
        // Gracefully degrade to main-thread timestamp-anchored interval
        disposeWorker();
        if (endTimeMs !== null) {
          startFallbackInterval();
        }
      };
      worker = instance;
      return worker;
    } catch {
      disposeWorker();
      return null;
    }
  };

  const disposeWorker = () => {
    if (worker) {
      worker.terminate();
      worker = null;
    }
    if (workerUrl) {
      URL.revokeObjectURL(workerUrl);
      workerUrl = null;
    }
  };

  const emitFromClock = () => {
    if (endTimeMs === null) return;
    const remaining = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
    deliver(remaining);
    if (remaining <= 0) {
      clearFallback();
      endTimeMs = null;
    }
  };

  const startFallbackInterval = () => {
    clearFallback();
    intervalId = setInterval(emitFromClock, 250);
  };

  const start = (remainingSeconds: number) => {
    const safeRemaining = Math.max(0, Math.round(remainingSeconds));
    endTimeMs = Date.now() + safeRemaining * 1000;
    lastEmitted = safeRemaining;

    if (safeRemaining <= 0) {
      stop();
      return;
    }

    const activeWorker = initWorker();
    if (activeWorker) {
      activeWorker.postMessage({ type: 'start', endTimeMs });
    } else {
      startFallbackInterval();
    }
  };

  const stop = () => {
    endTimeMs = null;
    lastEmitted = null;
    clearFallback();
    if (worker) {
      worker.postMessage({ type: 'stop' });
    }
  };

  const syncNow = () => {
    if (endTimeMs === null) return;
    if (worker) {
      worker.postMessage({ type: 'sync' });
    } else {
      emitFromClock();
    }
  };

  const dispose = () => {
    stop();
    disposeWorker();
  };

  return { start, stop, syncNow, dispose };
}
