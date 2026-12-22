import { markAndAdvance, markFocused } from "../store/actions";
import { selectVisiblePhotos } from "../store/selector";
import { usePhotoStore } from "../store/usePhotoStore";

// Touch-screen version of the P / X / U keys: a bar under the grid that acts
// on the focused photo (tap a tile to focus it). Only shown on touch devices
// (`pointer-coarse:`), so desktop keeps the keyboard flow.

const BUTTON =
  "flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-medium transition-colors active:scale-[0.97]";

export function MobileCullBar() {
  const photo = usePhotoStore(
    (s) => selectVisiblePhotos(s)[s.focusedIndex] ?? null,
  );
  const status = usePhotoStore((s) =>
    photo ? s.statuses[photo.id] : undefined,
  );

  return (
    <div className="hidden shrink-0 flex-col gap-2 border-t border-zinc-800/80 bg-zinc-950/95 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur pointer-coarse:flex">
      {/* Which photo the buttons act on, and its current flag. */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="min-w-0 truncate text-zinc-400">
          {photo ? photo.name : "No photo selected"}
        </span>
        <span
          className={`shrink-0 font-medium ${
            status === "pick"
              ? "text-green-400"
              : status === "reject"
                ? "text-red-400"
                : "text-zinc-500"
          }`}
        >
          {status === "pick"
            ? "Picked"
            : status === "reject"
              ? "Rejected"
              : "Unmarked"}
        </span>
      </div>

      <div className="flex gap-2">
        {/* Pick / Reject jump to the next photo, same as the P / X keys. */}
        <button
          type="button"
          disabled={!photo}
          onClick={() => markAndAdvance("pick")}
          className={`${BUTTON} bg-green-500/15 text-green-300 active:bg-green-500/25 disabled:opacity-40`}
        >
          <span aria-hidden="true">✓</span> Pick
        </button>
        <button
          type="button"
          disabled={!photo}
          onClick={() => markAndAdvance("reject")}
          className={`${BUTTON} bg-red-500/15 text-red-300 active:bg-red-500/25 disabled:opacity-40`}
        >
          <span aria-hidden="true">✕</span> Reject
        </button>
        <button
          type="button"
          disabled={!photo || !status}
          onClick={() => markFocused(null)}
          className={`${BUTTON} bg-zinc-800 text-zinc-300 active:bg-zinc-700 disabled:opacity-40`}
        >
          <span aria-hidden="true">↺</span> Unflag
        </button>
      </div>
    </div>
  );
}
