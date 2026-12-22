import { Button, Dialog, Typography } from "pure-raw-ui";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  BENCHMARK_SIZE,
  runBenchmark,
  type BenchmarkResult,
} from "../lib/benchmark";
import { POOL_SIZE } from "../lib/thumbnail";
import { setPerfModalOpen, usePerfStore } from "../store/usePerfStore";
import { usePhotoStore } from "../store/usePhotoStore";

// Shows real numbers measured during the current import, a comparison with an
// unoptimized grid, and an optional benchmark. Opened from the ⚡ button in
// the header, and opens by itself when an import finishes.

/** 420 → "420 ms", 3200 → "3.2 s"; null (not measured yet) → "…" */
function fmtMs(ms: number | null) {
  if (ms === null) return "…";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

const fmtNum = (n: number) => n.toLocaleString();

/** How much smaller `part` is than `total`, as a whole percentage. */
const reductionPct = (part: number, total: number) =>
  total === 0 ? 0 : Math.round((1 - part / total) * 100);

// ---------- small building blocks ----------

/** Small uppercase heading above each section. */
function SectionTitle({ children }: { children: string }) {
  return (
    <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
      {children}
    </h3>
  );
}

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
    <div className="rounded-xl bg-zinc-800/50 p-3 ring-1 ring-white/10">
      <div className="text-xs text-zinc-400">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular-nums text-zinc-50">
        {value}
      </div>
      {hint && (
        <div className="mt-1 text-[11px] leading-snug text-zinc-500">
          {hint}
        </div>
      )}
    </div>
  );
}

/**
 * One comparison row. `pct` (when given) draws a bar showing how much of the
 * unoptimized amount Winnow actually used, plus a "% fewer" badge.
 */
function CompareRow({
  label,
  description,
  winnow,
  unoptimized,
  part,
  total,
}: {
  label: string;
  description: string; // plain-words explanation shown under the label
  winnow: string;
  unoptimized: string;
  part?: number;
  total?: number;
}) {
  const hasRatio = part !== undefined && total !== undefined && total > 0;
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-zinc-200">{label}</span>
        <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
          <span className="font-semibold text-emerald-300">{winnow}</span>
          <span className="text-zinc-500">vs</span>
          <span className="text-zinc-300">{unoptimized}</span>
        </span>
      </div>
      <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
        {description}
      </p>
      {hasRatio && (
        <div className="mt-2 flex items-center gap-2">
          {/* Track = everything the unoptimized grid would do;
              fill = the share Winnow actually did. */}
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-700/70">
            <div
              className="h-full rounded-full bg-emerald-400"
              style={{ width: `${Math.max(1, (part / total) * 100)}%` }}
            />
          </div>
          <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
            {reductionPct(part, total)}% fewer
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * A benchmark bar: width is this run's time relative to the slower run.
 * `ms` is null before the benchmark has run: shows "—" and an empty bar.
 */
function BenchBar({
  label,
  ms,
  slowest,
  fast,
}: {
  label: string;
  ms: number | null;
  slowest: number;
  fast: boolean;
}) {
  return (
    <div>
      <div className="flex justify-between gap-3 text-xs">
        <span className="text-zinc-300">{label}</span>
        <span
          className={`font-medium tabular-nums ${fast ? "text-emerald-300" : "text-zinc-400"}`}
        >
          {ms === null ? "—" : fmtMs(ms)}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-700/70">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${fast ? "bg-emerald-400" : "bg-zinc-500"}`}
          style={{ width: ms === null ? 0 : `${(ms / slowest) * 100}%` }}
        />
      </div>
    </div>
  );
}

// ---------- the modal ----------

export function PerfModal() {
  // Open state lives in the store: endImport() flags an open even before
  // this component has mounted (it only renders once photos exist).
  const open = usePerfStore((s) => s.modalOpen);
  const perf = usePerfStore();
  const photos = usePhotoStore((s) => s.photos);

  // Tiles that really exist in the page right now. Counted one frame after
  // the modal opens, and again whenever a thumbnail finishes: when the modal
  // opens right after an import the grid may not have painted yet.
  const [renderedTiles, setRenderedTiles] = useState(0);
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() =>
      setRenderedTiles(document.querySelectorAll("[data-tile]").length),
    );
    return () => cancelAnimationFrame(frame);
  }, [open, perf.done]);

  // Benchmark result, tagged with the import it ran on so it disappears
  // when a new folder is opened.
  const [bench, setBench] = useState<
    (BenchmarkResult & { importId: number }) | null
  >(null);
  const [running, setRunning] = useState(false);
  const result = bench?.importId === perf.importId ? bench : null;

  async function onRunBenchmark() {
    setRunning(true);
    try {
      const importId = perf.importId;
      const r = await runBenchmark(photos.map((p) => p.file));
      setBench({ ...r, importId });
    } finally {
      setRunning(false);
    }
  }

  const total = perf.photoCount;
  const avgThumbMs = perf.done ? perf.totalThumbMs / perf.done : null;

  // For the benchmark bars: the slower run fills the whole bar.
  const slowest = result ? Math.max(result.workersMs, result.mainThreadMs) : 0;
  const speedup = result ? result.mainThreadMs / result.workersMs : 0;

  return (
    <Dialog open={open} onOpenChange={setPerfModalOpen}>
      <Dialog.Trigger variant="secondary" size="small" aria-label="Performance">
        <span aria-hidden="true">⚡</span>
        <span className="max-sm:hidden"> Perf</span>
      </Dialog.Trigger>

      {/* Same portal pattern as ExportButton: render on top of everything. */}
      {createPortal(
        <>
          {/* pure-raw-ui styles its dialog with CSS variables set on :root
              (e.g. --dialog-bg: #fff). A plain `bg-zinc-950` class doesn't
              beat that, so we set those same variables on the elements
              instead: a variable set on an element wins over :root. */}

          {/* Darker, blurred backdrop so the modal stands out. */}
          <Dialog.Overlay __unsafeClassName="[--dialog-overlay-bg:rgb(0_0_0/0.6)] backdrop-blur-sm" />

          <Dialog.Content
            aria-label="Performance"
            __unsafeClassName={[
              // Dark theme, via the library's own variables. Dialog.Close
              // sits inside Content, so it picks up the close-* ones too.
              "[--dialog-bg:var(--color-zinc-900)]",
              "[--dialog-border-color:var(--color-zinc-700)]",
              "[--dialog-shadow:0_24px_60px_rgb(0_0_0/0.5)]",
              "[--dialog-border-radius:16px]",
              "[--dialog-padding:20px]",
              "[--dialog-width:32rem]",
              "[--dialog-max-width:calc(100vw-2rem)]",
              "[--dialog-close-color:var(--color-zinc-400)]",
              "[--dialog-close-hover-bg:var(--color-zinc-700)]",
              "[--dialog-close-hover-color:var(--color-zinc-100)]",
              // Scroll inside the modal on short (phone) screens.
              "max-h-[85dvh] overflow-y-auto text-zinc-100",
            ].join(" ")}
          >
            <Dialog.Close aria-label="Close">✕</Dialog.Close>

            {/* Header */}
            <div className="flex items-center gap-3 pr-8">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/20">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="size-4"
                >
                  <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
                </svg>
              </span>
              <div>
                <Typography
                  as="h2"
                  variant="subtitle1"
                  weight="semibold"
                  // color="inherit" drops the library text color, so ours wins.
                  color="inherit"
                  __unsafeClassName="text-zinc-50"
                >
                  Performance
                </Typography>
                <Typography
                  variant="caption"
                  color="inherit"
                  __unsafeClassName="block text-zinc-500"
                >
                  Measured live during this import
                </Typography>
              </div>
            </div>

            {/* 1. Live numbers */}
            <section className="mt-5">
              <SectionTitle>Live</SectionTitle>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat label="Photos imported" value={fmtNum(total)} />
                <Stat
                  label="Files indexed"
                  value={fmtMs(perf.importMs)}
                  hint="Turning the files into a sorted photo list"
                />
                <Stat
                  label="First thumbnail"
                  value={fmtMs(perf.firstThumbMs)}
                  hint="From import start to the first preview ready"
                />
                <Stat
                  label="Avg per thumbnail"
                  value={fmtMs(avgThumbMs)}
                  hint="Decode, resize and encode one photo in a worker"
                />
                <Stat
                  label="Thumbnails made"
                  value={fmtNum(perf.done)}
                  hint="Only for tiles that came into view"
                />
                <Stat
                  label="Worker pool"
                  value={`${POOL_SIZE} workers`}
                  hint="Running in parallel, off the main thread"
                />
              </div>
            </section>

            {/* 2. Optional benchmark: real elapsed times, no extrapolation. */}
            <section className="mt-5">
              <SectionTitle>Benchmark</SectionTitle>
              <div className="rounded-xl bg-zinc-800/50 p-3 ring-1 ring-white/10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="min-w-0 flex-1 text-xs leading-relaxed text-zinc-400">
                    Same {BENCHMARK_SIZE} photos, same thumbnail code: workers
                    first, then the main thread.
                  </p>
                  {/* Accent button so the one action in the modal is obvious. */}
                  <Button
                    size="small"
                    disabled={running || photos.length === 0}
                    onClick={onRunBenchmark}
                    // Same trick as the dialog: recolor via the library's
                    // --button-primary-* variables (indigo → emerald).
                    __unsafeClassName={[
                      "[--button-primary-bg:var(--color-emerald-400)]",
                      "[--button-primary-border:var(--color-emerald-400)]",
                      "[--button-primary-hover:var(--color-emerald-300)]",
                      "[--button-primary-active:var(--color-emerald-500)]",
                      "[--button-primary-text:var(--color-zinc-950)]",
                      "gap-1.5 rounded-lg font-semibold disabled:opacity-50",
                    ].join(" ")}
                  >
                    {running ? (
                      <span className="size-3 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                        className="size-3"
                      >
                        <path d="M7 4v16l13-8z" />
                      </svg>
                    )}
                    {running
                      ? "Running…"
                      : result
                        ? "Run again"
                        : "Run benchmark"}
                  </Button>
                </div>

                {/* Both runs are always listed; times fill in after a run. */}
                <div className="mt-4 space-y-3">
                  <BenchBar
                    label={`With workers (${POOL_SIZE} in parallel)`}
                    ms={result?.workersMs ?? null}
                    slowest={slowest}
                    fast={!!result && result.workersMs <= result.mainThreadMs}
                  />
                  <BenchBar
                    label="Without workers (main thread)"
                    ms={result?.mainThreadMs ?? null}
                    slowest={slowest}
                    fast={!!result && result.mainThreadMs < result.workersMs}
                  />
                  <p className="text-xs text-zinc-500">
                    {result
                      ? `${result.count} photos per run · ${
                          speedup >= 1
                            ? `with workers was ${speedup.toFixed(1)}× faster`
                            : `without workers was ${(1 / speedup).toFixed(1)}× faster`
                        }`
                      : "Not run yet."}
                  </p>
                </div>
              </div>
            </section>

            {/* 3. Winnow vs. a grid that renders and processes everything up front */}
            <section className="mt-5">
              <SectionTitle>Winnow vs. unoptimized</SectionTitle>
              <div className="divide-y divide-zinc-700/60 rounded-xl bg-zinc-800/50 px-3 ring-1 ring-white/10">
                {/* Virtualization: only tiles near the screen are mounted. */}
                <CompareRow
                  label="Rendered tiles"
                  description="Photo cards that exist in the page right now. Winnow only builds the ones on or near the screen, and builds the rest as you scroll."
                  winnow={fmtNum(renderedTiles)}
                  unoptimized={fmtNum(total)}
                  part={renderedTiles}
                  total={total}
                />
                {/* Lazy loading: thumbnails only for tiles that were shown. */}
                <CompareRow
                  label="Thumbnails generated"
                  description="Small preview images made from your full-size photos. Winnow only makes one when its tile comes into view, not for every photo up front."
                  winnow={fmtNum(perf.done)}
                  unoptimized={fmtNum(total)}
                  part={perf.done}
                  total={total}
                />
                {/* Workers: decoding happens off the main thread. */}
                <CompareRow
                  label="Processing"
                  description="Where those previews are made. Background workers leave the main thread free, so scrolling and clicks stay smooth."
                  winnow={`${POOL_SIZE} workers`}
                  unoptimized="main thread"
                />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Unoptimized = no virtualization or lazy loading: every tile
                rendered and every thumbnail made up front, on the main thread.
              </p>
            </section>
          </Dialog.Content>
        </>,
        document.body,
      )}
    </Dialog>
  );
}
