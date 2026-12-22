import { OpenFolderButton } from "./OpenFolderButton";
import { SampleButtons } from "./SampleButtons";

// Shared props for the small line icons below (Lucide-style, 24×24).
const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: "size-4",
} as const;

// Full class strings (not built from parts) so Tailwind can find them.
const FEATURES = [
  {
    title: "Virtualized grid",
    body: "Only the rows on screen are rendered, so 5,000 photos scroll as smoothly as 50.",
    accent: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/30",
    icon: (
      <svg {...iconProps}>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    title: "Off-thread thumbnails",
    body: "A pool of Web Workers decodes and resizes images, so the page never freezes while loading.",
    accent: "bg-sky-400/10 text-sky-300 ring-sky-400/30",
    icon: (
      <svg {...iconProps}>
        <rect x="5" y="5" width="14" height="14" rx="2" />
        <rect x="9" y="9" width="6" height="6" />
        <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
      </svg>
    ),
  },
  {
    title: "Keyboard-first",
    body: "Arrows to move, P to pick, X to reject. Each mark jumps to the next photo.",
    accent: "bg-amber-400/10 text-amber-300 ring-amber-400/30",
    icon: (
      <svg {...iconProps}>
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
      </svg>
    ),
  },
  {
    title: "Private and persistent",
    body: "Everything runs in your browser. Nothing is uploaded, and marks survive a reload.",
    accent: "bg-violet-400/10 text-violet-300 ring-violet-400/30",
    icon: (
      <svg {...iconProps}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
];

export function EmptyState() {
  return (
    // min-h-full (not h-full) so the page can scroll on short phone screens.
    <div className="flex min-h-full items-center justify-center p-6">
      <div className="flex w-full max-w-xl flex-col items-center text-center">
        <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-zinc-800 ring-1 ring-white/10">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
            className="size-7 text-zinc-200"
          >
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <circle cx="9" cy="10" r="1.75" />
            <path d="m21 16-5-5-8 8" />
          </svg>
        </div>

        <h2 className="text-balance text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
          Sort through thousands of photos, fast
        </h2>
        <p className="mt-2 mb-6 text-sm text-zinc-400">
          Pick the keepers, reject the rest, export each group.
        </p>

        {/* Main action + built-in samples. */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <OpenFolderButton />
          <SampleButtons />
        </div>

        <ul className="mt-8 grid w-full gap-3 text-left sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li
              key={f.title}
              className="flex gap-3 rounded-xl bg-zinc-900/80 p-4 ring-1 ring-zinc-800 transition-colors hover:ring-zinc-700"
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-lg ring-1 ${f.accent}`}
              >
                {f.icon}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-medium text-zinc-100">{f.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                  {f.body}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-6 max-w-md text-xs leading-relaxed text-zinc-400">
          No big photo folder? Open{" "}
          <a
            href="?stress=50"
            className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-emerald-300 hover:bg-zinc-700"
          >
            /?stress=50
          </a>{" "}
          and pick any folder: each photo is repeated 50 times, so 20 photos
          become 1,000.
        </p>
      </div>
    </div>
  );
}
