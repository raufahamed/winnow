import type { ThumbJob, ThumbResult } from "../types";
import { recordPoolIdle, recordThumb } from "../store/usePerfStore";

// Creates and manages multiple Web Workers based on the pool size.
// Uses queue, idle, and inFlight to manage pending jobs, available workers,
// and photos currently being processed without generating duplicate thumbnails.
// Once a thumbnail is generated, caches its URL and notifies all registered listeners.
// Also handles cleanup of callbacks, pending jobs, and cached thumbnail URLs.

// A callback that receives the generated thumbnail URL when it's ready.
type Listener = (url: string) => void;

// Limit the worker pool to 1–4 workers based on available CPU cores.
// Exported so the perf modal can say how many workers ran in parallel.
export const POOL_SIZE = Math.min(
  4,
  Math.max(1, (navigator.hardwareConcurrency ?? 4) - 1),
);

// Stores generated thumbnail URLs using the photo ID as the key.
const cache = new Map<string, string>();

// Stores callbacks waiting for a thumbnail, grouped by photo ID.
// Multiple components can receive the same generated thumbnail.
const listeners = new Map<string, Set<Listener>>();

// Tracks photo IDs currently being processed by workers
// to prevent duplicate thumbnail generation.
const inFlight = new Set<string>();

// Stores pending thumbnail jobs until a worker becomes available.
let queue: ThumbJob[] = [];

// Stores available workers that are not currently processing any job.
const idle: Worker[] = [];

// Create a fixed number of reusable workers based on POOL_SIZE.
for (let i = 0; i < POOL_SIZE; i++) {
  const worker = new Worker(
    // Resolve the worker file relative to the current module.
    new URL("../workers/thumbnail.worker.ts", import.meta.url),
    // Enable ES module support inside the worker.
    { type: "module" },
  );
  // Listen for thumbnail results and pass the completed worker
  // along with its result to handleResult.
  worker.onmessage = (e: MessageEvent<ThumbResult>) =>
    handleResult(worker, e.data);
  // Register the newly created worker as available for thumbnail jobs.
  idle.push(worker);
}

function handleResult(worker: Worker, { id, blob, stats }: ThumbResult) {
  // Hand the worker's timing numbers to the perf store.
  if (stats) recordThumb(stats);

  // Remove the completed photo ID from the processing set.
  inFlight.delete(id);
  // Make the completed worker available for another thumbnail job.
  idle.push(worker);

  // Check whether the worker successfully generated a thumbnail.
  if (blob) {
    // Create a temporary URL to display the thumbnail in the browser.
    const url = URL.createObjectURL(blob);

    // Cache the generated thumbnail URL to avoid regenerating
    // the same thumbnail when it is requested again.
    cache.set(id, url);

    // Notify all registered callbacks waiting for this photo's thumbnail.
    listeners.get(id)?.forEach((notify) => notify(url));
  }

  listeners.delete(id);
  pump();

  // Nothing waiting and nothing running: every tile on screen has its
  // thumbnail. The perf store treats the first time this happens as
  // "first screen ready".
  if (queue.length === 0 && inFlight.size === 0) recordPoolIdle();
}

// Assign pending thumbnail jobs to any available workers.
function pump() {
  while (idle.length > 0 && queue.length > 0) {
    const worker = idle.pop();
    const job = queue.pop()!;
    inFlight.add(job.id);
    // Send the photo ID and file to the selected worker.
    worker?.postMessage(job);
  }
}

// Retrieve an existing thumbnail URL using the photo ID.
// Returns undefined if the thumbnail hasn't been cached.
export function getCachedThumbnail(id: string) {
  return cache.get(id);
}

// Request a thumbnail and notify the caller when its URL is ready.
export function requestThumbnail(id: string, file: File, onReady: Listener) {
  // Retrieve any existing callbacks waiting for this photo's thumbnail.
  let set = listeners.get(id);
  if (!set) {
    set = new Set();
    // Register the Set in the listeners Map using the photo ID.
    listeners.set(id, set);
    // Only create a new job if the photo is not already
    // being processed by another worker.
    if (!inFlight.has(id)) {
      queue.push({ id, file });
      pump();
    }
  }
  // Register the caller's callback to receive the generated thumbnail URL.
  set.add(onReady);

  return () => {
    // Remove this component's callback from the listener Set.
    set.delete(onReady);
    if (set.size > 0) return;
    listeners.delete(id);
    queue = queue.filter((job) => job.id !== id);
  };
}

export function clearThumbnails() {
  cache.forEach((url) => URL.revokeObjectURL(url));
  cache.clear();
  listeners.clear();
  queue = [];
}
