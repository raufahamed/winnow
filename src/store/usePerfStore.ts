import { create } from "zustand";

// Performance numbers for the current import, shown in the perf modal.
// Only real measurements, no estimates. Not persisted.

interface PerfState {
  importId: number; // goes up by one on every import
  photoCount: number;
  importMs: number | null; // time to read the file list and build Photo objects
  firstThumbMs: number | null; // import start → first thumbnail ready
  done: number; // thumbnails generated in this import
  totalThumbMs: number; // sum of every worker job's time (for the average)
  modalOpen: boolean; // perf modal visibility
  modalPending: boolean; // open the modal once the first batch of thumbnails is done
}

export const usePerfStore = create<PerfState>()(() => ({
  importId: 0,
  photoCount: 0,
  importMs: null,
  firstThumbMs: null,
  done: 0,
  totalThumbMs: 0,
  modalOpen: false,
  modalPending: false,
}));

export function setPerfModalOpen(open: boolean) {
  usePerfStore.setState({ modalOpen: open });
}

// When the current import started (a performance.now() timestamp).
let importStartedAt = 0;

/** Call right before reading the chosen files. Resets all numbers. */
export function startImport() {
  importStartedAt = performance.now();
  usePerfStore.setState((s) => ({
    importId: s.importId + 1,
    photoCount: 0,
    importMs: null,
    firstThumbMs: null,
    done: 0,
    totalThumbMs: 0,
  }));
}

/** Call right after the photos are in the store. */
export function endImport(photoCount: number) {
  usePerfStore.setState({
    photoCount,
    importMs: performance.now() - importStartedAt,
    modalPending: photoCount > 0,
  });
}

/** Called by the thumbnail pool when it has no queued or running jobs. */
export function onThumbsIdle() {
  const s = usePerfStore.getState();
  if (s.modalPending && s.done > 0) {
    usePerfStore.setState({ modalPending: false, modalOpen: true });
  }
}

/**
 * Called by the thumbnail pool when a worker finishes a photo.
 * `importId` is the import the job was sent for: results from an older
 * import (still running when a new folder was opened) are ignored.
 */
export function recordThumb(ms: number, importId: number) {
  usePerfStore.setState((s) => {
    if (importId !== s.importId) return s;
    return {
      done: s.done + 1,
      totalThumbMs: s.totalThumbMs + ms,
      // Only set on the first thumbnail of this import.
      firstThumbMs: s.firstThumbMs ?? performance.now() - importStartedAt,
    };
  });
}
