import type { Context } from 'hono';
import { streamSSE } from 'hono/streaming';
import { getDockSnapshot, subscribeToDock } from './dock';

const REFRESH_INTERVAL_MS = 15_000;

export function streamDockEvents(context: Context) {
  return streamSSE(context, async (stream) => {
    let updatePending = false;
    let wake: (() => void) | undefined;

    const unsubscribe = subscribeToDock(() => {
      updatePending = true;
      wake?.();
    });
    stream.onAbort(() => wake?.());

    try {
      while (!stream.aborted) {
        updatePending = false;
        await stream.writeSSE({
          event: 'update',
          data: JSON.stringify(getDockSnapshot()),
        });

        if (updatePending || stream.aborted) {
          continue;
        }

        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, REFRESH_INTERVAL_MS);
          wake = () => {
            clearTimeout(timer);
            resolve();
          };
        });
        wake = undefined;
      }
    } finally {
      unsubscribe();
    }
  });
}
