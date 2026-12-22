import { Button, Dialog, Typography } from "pure-raw-ui";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { runBaseline } from "../lib/baseline";
import { POOL_SIZE } from "../lib/thumbnail";
import {
  decodeSamples,
  setBaseline,
  setPerfModalOpen,
  usePerfStore,
  withoutLongTaskTracking,
} from "../store/usePerfStore";
import { usePhotoStore } from "../store/usePhotoStore";

// Shows how fast this import was, next to an estimate of how slow it would be
// without Web Workers and without a virtualized grid.
//
// "Winnow" numbers are measured live. "Without" numbers are estimates: we
// measure a small sample and multiply by the photo count, because really
// doing it for thousands of photos would freeze or crash the tab.

// ---------- small formatting helpers ----------

/** 420 → "420 ms", 3200 → "3.2 s", 95000 → "1.6 min" */
function fmtMs(ms: number | null) {
  if (ms === null) return "…";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`;
  return `${(ms / 60_000).toFixed(1)} min`;
}

/** Bytes → "12 MB" / "3.4 GB" */
function fmtBytes(bytes: number) {
  if (bytes < 1e9) return `${Math.round(bytes / 1e6).toLocaleString()} MB`;
  return `${(bytes / 1e9).toFixed(1)} GB`;
}

const fmtNum = (n: number) => Math.round(n).toLocaleString();

/** The value below which 95% of samples fall ("the slow 5% start here"). */
function p95(samples: number[]) {
  if (samples.length === 0) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
}

/** Counts what's really in the page right now: grid elements and tiles. */
function countGridElements() {
  const grid = document.querySelector("[data-photo-grid]");
  return {
    elements: grid?.getElementsByTagName("*").length ?? 0,
    tiles: grid?.querySelectorAll("[data-tile]").length ?? 0,
  };
}

// ---------- layout pieces ----------

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg bg-zinc-900 p-3 ring-1 ring-zinc-800">
      <div className="text-xs text-zinc-400">{label}</div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-50">
        {value}
      </div>
      {hint && <div className="text-xs text-zinc-500">{hint}</div>}
    </div>
  );
}

function Row({
  label,
  ours,
  without,
}: {
  label: string;
  ours: ReactNode;
  without: ReactNode;
}) {
  return (
    <tr className="border-t border-zinc-800">
      <th scope="row" className="py-2 pr-3 text-left font-normal text-zinc-300">
        {label}
      </th>
      <td className="py-2 pr-3 text-right font-medium tabular-nums text-emerald-300">
        {ours}
      </td>
      <td className="py-2 text-right font-medium tabular-nums text-rose-300">
        {without}
      </td>
    </tr>
  );
}

// ---------- the modal ----------

export function PerfModal() {
  const perf = usePerfStore();
  const photos = usePhotoStore((s) => s.photos);
  const [running, setRunning] = useState(false);
  const [dom, setDom] = useState({ elements: 0, tiles: 0 });

  // Each time the modal opens, take a snapshot of what's in the page.
  // requestAnimationFrame waits one frame so the grid is fully painted.
  useEffect(() => {
    if (!perf.modalOpen) return;
    const frame = requestAnimationFrame(() => setDom(countGridElements()));
    return () => cancelAnimationFrame(frame);
  }, [perf.modalOpen]);

  const n = perf.photoCount;
  const avgDecode = perf.done ? perf.totalDecodeMs / perf.done : 0;

  // Average pixels per photo × 4 bytes (red, green, blue, alpha) = memory one
  // decoded image takes. Times n = memory for every photo at once.
  const avgSrcBytes = perf.done ? (perf.srcPixels / perf.done) * 4 : 0;
  const avgThumbBytes = perf.done ? (perf.thumbPixels / perf.done) * 4 : 0;

  // Page elements one tile needs, so we can estimate "all tiles at once".
  const perTile = dom.tiles ? dom.elements / dom.tiles : 0;

  const base = perf.baseline;

  async function onRunBaseline() {
    setRunning(true);
    try {
      // The test freezes the page on purpose: keep that out of Winnow's
      // own "Page frozen" number.
      setBaseline(await withoutLongTaskTracking(() => runBaseline(photos)));
    } finally {
      setRunning(false);
    }
  }

  return (
    <Dialog open={perf.modalOpen} onOpenChange={setPerfModalOpen}>
      {/* Header button. Shows the "first screen ready" time once known. */}
      <Dialog.Trigger variant="secondary" size="small" aria-label="Performance">
        <span aria-hidden="true">⚡</span>
        <span className="tabular-nums max-sm:hidden">
          {" "}
          {fmtMs(perf.firstScreenMs)}
        </span>
      </Dialog.Trigger>

      {/* Same portal pattern as ExportButton: render on top of everything. */}
      {createPortal(
        <>
          <Dialog.Overlay />
          <Dialog.Content aria-label="Performance">
            <Dialog.Close aria-label="Close">✕</Dialog.Close>

            <Typography as="h2" variant="subtitle1" weight="semibold">
              Performance
            </Typography>
            <Typography variant="body2" color="secondary">
              {fmtNum(n)} photos · {POOL_SIZE} workers in parallel
            </Typography>

            {/* --- Real numbers measured during this import --- */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label="Files indexed" value={fmtMs(perf.importMs)} />
              <Stat label="First thumbnail" value={fmtMs(perf.firstThumbMs)} />
              <Stat
                label="First screen ready"
                value={fmtMs(perf.firstScreenMs)}
              />
              <Stat
                label="Per photo (avg)"
                value={fmtMs(avgDecode)}
                hint={`slowest 5%: ${fmtMs(p95(decodeSamples))}`}
              />
              <Stat
                label="Thumbnails made"
                value={fmtNum(perf.done)}
                hint="only for tiles you've scrolled to"
              />
              <Stat
                label="Page frozen"
                value={perf.longTaskSupported ? fmtMs(perf.longTaskMs) : "n/a"}
                hint={
                  perf.longTaskSupported
                    ? "tasks over 50 ms"
                    : "Chrome/Edge only"
                }
              />
            </div>

            {/* --- Side-by-side: what we do vs the simple approach --- */}
            <table className="mt-5 w-full text-sm">
              <thead>
                <tr className="text-xs text-zinc-400">
                  <th className="pb-2 text-left font-normal">For all photos</th>
                  <th className="pb-2 pr-3 text-right font-normal">Winnow</th>
                  <th className="pb-2 text-right font-normal">Without*</th>
                </tr>
              </thead>
              <tbody>
                {/* Virtualization: only on-screen tiles exist in the page. */}
                <Row
                  label="Page elements"
                  ours={fmtNum(dom.elements)}
                  without={perTile ? fmtNum(perTile * n) : "…"}
                />
                {/* Thumbnails vs showing every original photo at full size. */}
                <Row
                  label="Image memory"
                  ours={avgThumbBytes ? fmtBytes(avgThumbBytes * n) : "…"}
                  without={avgSrcBytes ? fmtBytes(avgSrcBytes * n) : "…"}
                />
                {/* Workers split the work POOL_SIZE ways; without, one at a time. */}
                <Row
                  label="Make every thumbnail"
                  ours={avgDecode ? fmtMs((avgDecode * n) / POOL_SIZE) : "…"}
                  without={base ? fmtMs(base.avgBlockedMs * n) : "run test ↓"}
                />
                {/* Workers keep the main thread free; without, it's stuck. */}
                <Row
                  label="Page frozen meanwhile"
                  ours={perf.longTaskSupported ? fmtMs(perf.longTaskMs) : "~0"}
                  without={base ? fmtMs(base.avgBlockedMs * n) : "run test ↓"}
                />
              </tbody>
            </table>

            <p className="mt-3 text-xs leading-relaxed text-zinc-500">
              * Estimated: measured on a few photos, then multiplied by{" "}
              {fmtNum(n)}. Page elements and memory assume a plain grid that
              shows every original photo. The test below makes thumbnails on the
              main thread, the way an app without workers would.
            </p>

            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-zinc-400">
                {base
                  ? `Tested ${base.sampled} photos: ${fmtMs(base.avgBlockedMs)} frozen each, worst ${fmtMs(base.maxBlockedMs)}.`
                  : "The page will freeze for a moment during the test."}
              </span>
              <Button
                variant="outline"
                size="small"
                disabled={running || photos.length === 0}
                onClick={onRunBaseline}
              >
                {running
                  ? "Testing…"
                  : base
                    ? "Run again"
                    : "Run no-workers test"}
              </Button>
            </div>
          </Dialog.Content>
        </>,
        document.body,
      )}
    </Dialog>
  );
}
