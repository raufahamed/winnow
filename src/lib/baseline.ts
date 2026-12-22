import type { Baseline } from "../store/usePerfStore";
import type { Photo } from "../types";

// The "what if we had no workers?" test.
//
// This makes thumbnails the simple way most apps do: load the full photo into
// an <img>, draw it smaller onto a canvas, and save it as JPEG, all on the
// main thread. While that runs the page can't scroll, click, or animate.
//
// We only test a few photos (running all 5,000 would freeze the tab for
// minutes) and the perf modal multiplies the average by the photo count.

const SAMPLE_SIZE = 8;

// Same thumbnail size as the worker, so the comparison is fair.
const THUMB_SHORT_SIDE = 640;

/** Wait for the browser to download the file into the <img>. */
function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export async function runBaseline(photos: Photo[]): Promise<Baseline> {
  // The first photos are all different files, even in ?stress mode
  // (stress repeats the whole list, so the copies come later).
  const sample = photos.slice(0, SAMPLE_SIZE);
  const blocked: number[] = [];

  for (const photo of sample) {
    const url = URL.createObjectURL(photo.file);
    try {
      const img = await loadImage(url);

      // ⏱ From here to the end of toDataURL the main thread is stuck:
      // nothing else on the page can happen until this finishes.
      const start = performance.now();

      const scale = Math.min(
        1,
        THUMB_SHORT_SIDE / Math.min(img.naturalWidth, img.naturalHeight),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);

      // drawImage decodes the full-size photo right here (it isn't decoded
      // until something needs its pixels), then shrinks it.
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);

      // toDataURL encodes the JPEG synchronously, which blocks too.
      canvas.toDataURL("image/jpeg", 0.85);

      blocked.push(performance.now() - start);
    } finally {
      URL.revokeObjectURL(url);
    }

    // Give the browser a moment to repaint between photos, so the test
    // itself doesn't look like the whole app crashed.
    await new Promise((r) => setTimeout(r, 0));
  }

  const total = blocked.reduce((a, b) => a + b, 0);
  return {
    sampled: blocked.length,
    avgBlockedMs: blocked.length ? total / blocked.length : 0,
    maxBlockedMs: Math.max(0, ...blocked),
  };
}
