export interface EventBufferOptions<T> {
  write: (batch: T[]) => void;
  capacity: number;
  flushThreshold: number;
  flushIntervalMs: number;
  onWriteFailure: (failure: { error: unknown; kept: number; dropped: number }) => void;
}

export interface EventBuffer<T> {
  push(event: T): void;
  flush(): void;
  size(): number;
}

export function createEventBuffer<T>(options: EventBufferOptions<T>): EventBuffer<T> {
  const { write, capacity, flushThreshold, flushIntervalMs, onWriteFailure } = options;
  let pending: T[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastWriteFailed = false;
  let droppedSinceLastReport = 0;

  function keepNewest(events: T[]): void {
    const overflow = Math.max(0, events.length - capacity);
    droppedSinceLastReport += overflow;
    pending = events.slice(overflow);
  }

  function cancelTimer(): void {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function flush(): void {
    cancelTimer();
    if (pending.length === 0) return;
    const batch = pending;
    pending = [];
    try {
      write(batch);
      lastWriteFailed = false;
    } catch (error) {
      lastWriteFailed = true;
      keepNewest(batch.concat(pending));
      onWriteFailure({ error, kept: pending.length, dropped: droppedSinceLastReport });
      droppedSinceLastReport = 0;
      scheduleFlush();
    }
  }

  function scheduleFlush(): void {
    if (timer) return;
    timer = setTimeout(flush, flushIntervalMs);
  }

  return {
    push(event: T): void {
      pending.push(event);
      if (pending.length > capacity) {
        pending.shift();
        droppedSinceLastReport += 1;
      }
      if (!lastWriteFailed && pending.length >= flushThreshold) flush();
      else scheduleFlush();
    },
    flush,
    size: () => pending.length,
  };
}
