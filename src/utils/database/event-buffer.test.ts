import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createEventBuffer, type EventBufferOptions } from './event-buffer';

function bufferWith(overrides: Partial<EventBufferOptions<number>> = {}) {
  const written: number[][] = [];
  const failures: { kept: number; dropped: number }[] = [];
  let broken = false;
  const buffer = createEventBuffer<number>({
    write: (batch) => {
      if (broken) throw new Error('disk full');
      written.push(batch);
    },
    capacity: 5,
    flushThreshold: 3,
    flushIntervalMs: 1000,
    onWriteFailure: ({ kept, dropped }) => failures.push({ kept, dropped }),
    ...overrides,
  });
  return {
    buffer,
    written,
    failures,
    breakStorage: () => (broken = true),
    repairStorage: () => (broken = false),
  };
}

describe('createEventBuffer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('writes a batch once the threshold is reached', () => {
    const { buffer, written } = bufferWith();
    [1, 2, 3].forEach((event) => buffer.push(event));
    expect(written).toEqual([[1, 2, 3]]);
    expect(buffer.size()).toBe(0);
  });

  it('writes a partial batch when the interval elapses', () => {
    const { buffer, written } = bufferWith();
    buffer.push(1);
    vi.advanceTimersByTime(999);
    expect(written).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(written).toEqual([[1]]);
  });

  it('keeps a failed batch for the next attempt and reports the failure', () => {
    const { buffer, written, failures, breakStorage, repairStorage } = bufferWith();
    breakStorage();
    [1, 2, 3].forEach((event) => buffer.push(event));
    expect(failures).toEqual([{ kept: 3, dropped: 0 }]);
    repairStorage();
    vi.advanceTimersByTime(1000);
    expect(written).toEqual([[1, 2, 3]]);
  });

  it('never holds more than its capacity, dropping the oldest events', () => {
    const { buffer, written, failures, breakStorage, repairStorage } = bufferWith();
    breakStorage();
    for (let event = 1; event <= 12; event += 1) buffer.push(event);
    expect(buffer.size()).toBe(5);
    vi.advanceTimersByTime(1000);
    expect(failures).toEqual([
      { kept: 3, dropped: 0 },
      { kept: 5, dropped: 7 },
    ]);
    repairStorage();
    buffer.flush();
    expect(written).toEqual([[8, 9, 10, 11, 12]]);
  });

  it('after a failure, retries on the timer instead of on every new event', () => {
    const write = vi.fn(() => {
      throw new Error('database is locked');
    });
    const { buffer, failures } = bufferWith({ write });
    for (let event = 1; event <= 20; event += 1) buffer.push(event);
    expect(write).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    expect(write).toHaveBeenCalledTimes(2);
    expect(failures).toHaveLength(2);
  });

  it('goes back to threshold flushes once a write succeeds again', () => {
    const { buffer, written, breakStorage, repairStorage } = bufferWith();
    breakStorage();
    [1, 2, 3].forEach((event) => buffer.push(event));
    repairStorage();
    vi.advanceTimersByTime(1000);
    [4, 5, 6].forEach((event) => buffer.push(event));
    expect(written).toEqual([[1, 2, 3], [4, 5, 6]]);
  });

  it('flush writes whatever is pending right away', () => {
    const { buffer, written } = bufferWith();
    buffer.push(1);
    buffer.flush();
    expect(written).toEqual([[1]]);
    vi.advanceTimersByTime(1000);
    expect(written).toEqual([[1]]);
  });
});
