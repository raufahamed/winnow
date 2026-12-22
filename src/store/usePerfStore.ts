import { create } from "zustand";
import type { ThumbStats } from "../types";

// Collects performance numbers for the current import so the perf modal can
// show them. Not persisted: every import starts with fresh numbers.

/** Result of the "no workers" test run on the main thread. */
export interface Baseline {
  sampled: number; // how many photos were tested
  avgBlockedMs: number; // average time the page was frozen per photo
  maxBlockedMs: number; // worst single freeze
}

interface PerfState {
  photoCount: number;
  importMs: number | null; // time to read the file list and build Photo objects
  firstThumbMs: number | null; // import start → first thumbnail ready
  firstScreenMs: number | null; // import start → every requested thumbnail ready
  done: number; // thumbnails finished so far
  totalDecodeMs: number; // sum of every worker job's time
  srcPixels: number; // sum of original width × height
  thumbPixels: number; // sum of thumbnail width × height
  longTaskMs: number; // total time the main thread was blocked (> 50 ms tasks)
  longTaskSupported: boolean; // only Chromium browsers report long tasks
  baseline: Baseline | null;
  modalOpen: boolean;
}

const initial: Omit<PerfState, "modalOpen" | "longTaskSupported"> = {
  photoCount: 0,
  importMs: null,
  firstThumbMs: null,
  firstScreenMs: null,
  done: 0,
  totalDecodeMs: 0,
  srcPixels: 0,
  thumbPixels: 0,
  longTaskMs: 0,
  baseline: null,
};

export const usePerfStore = create<PerfState>()(() => ({
  ...initial,
  modalOpen: false,
  longTaskSupported:
    typeof PerformanceObserver !== "undefined" &&
    PerformanceObserver.supportedEntryTypes.includes("longtask"),
}));

// Every worker job's time, kept outside the store so we can compute the
// p95 (the "slow 5%") without copying a big array on every update.
export const decodeSamples: number[] = [];

// When the current import started (performance.now() timestamp).
let importStartedAt = 0;

// Watches for "long tasks": moments the main thread was busy for > 50 ms,
// which is when users feel the page freeze.
let longTaskObserver: PerformanceObserver | null = null;

// Open the modal automatically only once per visit, so it doesn't nag.
let autoOpened = false;

// Time windows to leave out of "page frozen". The no-workers test freezes the
// page on purpose, and that must not count against Winnow's own number.
const ignoredWindows: { start: number; end: number }[] = [];

/** Long tasks that started inside an ignored window don't count. */
function isIgnored(startTime: number) {
  return ignoredWindows.some((w) => startTime >= w.start && startTime <= w.end);
}

/**
 * Runs `work` and leaves any freezes it causes out of the long-task total.
 * We filter by time (not by pausing) because the browser reports long tasks
 * a little after they happen, sometimes after `work` is already done.
 */
export async function withoutLongTaskTracking<T>(work: () => Promise<T>) {
  const range = { start: performance.now(), end: Infinity };
  ignoredWindows.push(range);
  try {
    return await work();
  } finally {
    range.end = performance.now();
  }
}

/** Call right before reading the chosen files. Resets all numbers. */
export function startImport() {
  importStartedAt = performance.now();
  decodeSamples.length = 0;
  usePerfStore.setState(initial);

  // Restart the long-task watcher so it only counts this import.
  longTaskObserver?.disconnect();
  if (usePerfStore.getState().longTaskSupported) {
    longTaskObserver = new PerformanceObserver((list) => {
      const blocked = list
        .getEntries()
        .filter((entry) => !isIgnored(entry.startTime))
        .reduce((sum, entry) => sum + entry.duration, 0);
      usePerfStore.setState((s) => ({ longTaskMs: s.longTaskMs + blocked }));
    });
    longTaskObserver.observe({ type: "longtask" });
  }
}

/** Call right after the photos are in the store. */
export function endImport(photoCount: number) {
  usePerfStore.setState({
    photoCount,
    importMs: performance.now() - importStartedAt,
  });
}

/** Called by the thumbnail pool each time a worker finishes a photo. */
export function recordThumb(stats: ThumbStats) {
  decodeSamples.push(stats.ms);
  usePerfStore.setState((s) => ({
    done: s.done + 1,
    totalDecodeMs: s.totalDecodeMs + stats.ms,
    srcPixels: s.srcPixels + stats.srcW * stats.srcH,
    thumbPixels: s.thumbPixels + stats.w * stats.h,
    // Only set on the very first thumbnail of this import.
    firstThumbMs: s.firstThumbMs ?? performance.now() - importStartedAt,
  }));
}

/**
 * Called by the thumbnail pool when it has no work left. The first time that
 * happens, every tile on screen has its thumbnail: the "first screen" is ready.
 */
export function recordPoolIdle() {
  const s = usePerfStore.getState();
  if (s.firstScreenMs !== null || s.done === 0) return;

  usePerfStore.setState({
    firstScreenMs: performance.now() - importStartedAt,
    // Pop the modal open once, now that there are real numbers to show.
    modalOpen: !autoOpened || s.modalOpen,
  });
  autoOpened = true;
}

export function setPerfModalOpen(open: boolean) {
  usePerfStore.setState({ modalOpen: open });
}

export function setBaseline(baseline: Baseline) {
  usePerfStore.setState({ baseline });
}
