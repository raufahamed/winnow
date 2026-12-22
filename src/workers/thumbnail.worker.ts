import { makeThumbnail } from "../lib/makeThumbnail";
import type { ThumbJob, ThumbResult } from "../types";

// Runs in the background: makes one thumbnail per message, so the main
// thread (scrolling, clicks) never waits on image decoding.
self.onmessage = async (e: MessageEvent<ThumbJob>) => {
  // Extract the photo ID and original File from the received message.
  const { id, file } = e.data;

  // Start a stopwatch: we report how long this photo took to the perf modal.
  const startedAt = performance.now();

  try {
    const blob = await makeThumbnail(file);

    // Send the thumbnail back. The ID says which photo it belongs to;
    // `ms` is how long it took, for the perf modal's average.
    const ms = performance.now() - startedAt;
    self.postMessage({ id, blob, ms } satisfies ThumbResult);
  } catch (err) {
    // If thumbnail generation fails, send the error back to the main thread.
    self.postMessage({ id, error: String(err) } satisfies ThumbResult);
  }
};
