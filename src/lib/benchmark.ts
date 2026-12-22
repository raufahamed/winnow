import type { ThumbResult } from "../types";
import { makeThumbnail } from "./makeThumbnail";
import { POOL_SIZE } from "./thumbnail";

// Optional benchmark for the perf modal: makes thumbnails for the same few
// photos twice, with the exact same function (makeThumbnail):
//   1. in a pool of Web Workers, POOL_SIZE at a time (how Winnow works)
//   2. on the main thread, one after another (no workers)
// and reports the real elapsed time of each. No extrapolation.

export const BENCHMARK_SIZE = 8;

export interface BenchmarkResult {
  count: number; // photos processed in each run
  workersMs: number;
  mainThreadMs: number;
}

/** Waits for one worker to answer one message. */
function ask(worker: Worker, file: Blob) {
  return new Promise<ThumbResult>((resolve) => {
    worker.onmessage = (e: MessageEvent<ThumbResult>) => resolve(e.data);
    worker.postMessage({ id: "benchmark", file });
  });
}

/** Run 1: a fresh pool of workers (so the grid's own pool and cache are untouched). */
async function runWithWorkers(files: File[]) {
  const workers = Array.from(
    { length: POOL_SIZE },
    () =>
      new Worker(new URL("../workers/thumbnail.worker.ts", import.meta.url), {
        type: "module",
      }),
  );

  try {
    // Warm-up: an empty file fails instantly, but it makes each worker load
    // its code now, so start-up time isn't counted as processing time.
    await Promise.all(workers.map((w) => ask(w, new Blob())));

    const start = performance.now();
    let next = 0;
    // Each worker takes the next photo as soon as it's free, like the real pool.
    await Promise.all(
      workers.map(async (w) => {
        while (next < files.length) await ask(w, files[next++]);
      }),
    );
    return performance.now() - start;
  } finally {
    workers.forEach((w) => w.terminate());
  }
}

/** Run 2: the same work on the main thread, one photo at a time. */
async function runOnMainThread(files: File[]) {
  const start = performance.now();
  for (const file of files) await makeThumbnail(file);
  return performance.now() - start;
}

export async function runBenchmark(allFiles: File[]): Promise<BenchmarkResult> {
  const files = allFiles.slice(0, BENCHMARK_SIZE);

  // Read every file once first, so neither run gets the advantage of
  // files the operating system has already cached.
  await Promise.all(files.map((f) => f.arrayBuffer()));

  const workersMs = await runWithWorkers(files);
  const mainThreadMs = await runOnMainThread(files);
  return { count: files.length, workersMs, mainThreadMs };
}
