import { toast } from "pure-raw-ui";
import { useState } from "react";
import { loadSamples, SAMPLE_COUNT } from "../lib/samples";

// Two ways to try the app with built-in photos:
// - "Try samples": the 30 photos once.
// - "Stress test": the same 30 repeated 100×, i.e. 3,000 tiles, to show
//   virtualization and the worker pool under load.
const OPTIONS = [
  { label: `Try ${SAMPLE_COUNT} samples`, times: 1 },
  {
    label: `Stress test · ${(SAMPLE_COUNT * 100).toLocaleString()}`,
    times: 100,
  },
];

const buttonClass =
  "inline-flex cursor-pointer shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-100 ring-1 ring-zinc-700 transition-colors hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-wait disabled:opacity-60";

export function SampleButtons() {
  // Which option is loading (its `times`), plus download progress.
  const [loading, setLoading] = useState<number | null>(null);
  const [progress, setProgress] = useState("");

  async function onLoad(times: number) {
    setLoading(times);
    try {
      const count = await loadSamples(times, (done, total) =>
        setProgress(`${done}/${total}`),
      );
      toast({
        message: `Loaded ${count.toLocaleString()} sample photos`,
        type: "success",
        duration: 3000,
        position: "bottom-center",
      });
    } catch (err) {
      console.error(err);
      toast({
        message: "Couldn't load the sample photos",
        type: "error",
        position: "bottom-center",
      });
      // Only reset on failure: on success this component disappears,
      // because the empty state is replaced by the grid.
      setLoading(null);
      setProgress("");
    }
  }

  return (
    <>
      {OPTIONS.map((o) => (
        <button
          key={o.times}
          type="button"
          className={buttonClass}
          // Disable both while anything is loading, so two loads can't race.
          disabled={loading !== null}
          onClick={() => onLoad(o.times)}
        >
          {loading === o.times ? `Downloading ${progress}…` : o.label}
        </button>
      ))}
    </>
  );
}
