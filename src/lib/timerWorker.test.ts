import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createCountdownTicker } from './timerWorker';

describe('createCountdownTicker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down accurately using wall-clock end timestamp', () => {
    const ticks: number[] = [];
    const ticker = createCountdownTicker((remaining) => ticks.push(remaining));

    ticker.start(5);
    vi.advanceTimersByTime(1000);
    expect(ticks[ticks.length - 1]).toBe(4);

    vi.advanceTimersByTime(2000);
    expect(ticks[ticks.length - 1]).toBe(2);

    vi.advanceTimersByTime(2500);
    expect(ticks[ticks.length - 1]).toBe(0);

    ticker.dispose();
  });

  it('stops emitting after stop() is called', () => {
    const ticks: number[] = [];
    const ticker = createCountdownTicker((remaining) => ticks.push(remaining));

    ticker.start(10);
    vi.advanceTimersByTime(1000);
    const countAfterOneSec = ticks.length;

    ticker.stop();
    vi.advanceTimersByTime(5000);
    expect(ticks.length).toBe(countAfterOneSec);

    ticker.dispose();
  });

  it('emits updated remaining time on syncNow()', () => {
    const ticks: number[] = [];
    const ticker = createCountdownTicker((remaining) => ticks.push(remaining));

    ticker.start(10);
    vi.setSystemTime(Date.now() + 4000);
    ticker.syncNow();
    expect(ticks[ticks.length - 1]).toBe(6);

    ticker.dispose();
  });
});
