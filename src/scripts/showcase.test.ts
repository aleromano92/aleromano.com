import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sampleStream } from './showcase';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the sample answer of the showcase', () => {
  it('arrives piece by piece and then ends', async () => {
    const reader = sampleStream(['one ', 'two'], 100, 10).getReader();
    const read = async () => {
      const pending = reader.read();
      await vi.runAllTimersAsync();
      return pending;
    };

    expect(await read()).toEqual({ done: false, value: 'one ' });
    expect(await read()).toEqual({ done: false, value: 'two' });
    expect(await read()).toEqual({ done: true, value: undefined });
  });

  it('waits longer for the first piece than between the others', async () => {
    const wait = vi.spyOn(globalThis, 'setTimeout');
    const reader = sampleStream(['one ', 'two'], 4000, 350).getReader();
    const first = reader.read();
    await vi.runAllTimersAsync();
    await first;
    const second = reader.read();
    await vi.runAllTimersAsync();
    await second;

    expect(wait.mock.calls.map((call) => call[1]).slice(0, 2)).toEqual([4000, 350]);
  });
});
