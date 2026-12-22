import { Button, Dialog, toast, Typography } from "pure-raw-ui";
import { useState } from "react";
import { createPortal } from "react-dom";
import { canExport, exportGroups, type ExportGroup } from "../lib/export";
import { selectCounts } from "../store/selector";
import { usePhotoStore } from "../store/usePhotoStore";

const GROUPS: { value: ExportGroup; label: string }[] = [
  { value: "pick", label: "Picked" },
  { value: "reject", label: "Rejected" },
  { value: "unmarked", label: "Unmarked" },
];
const ALL = GROUPS.map((group) => group.value);

export function ExportButton() {
  const counts = usePhotoStore(selectCounts);
  const filter = usePhotoStore((state) => state.filter);

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<ExportGroup>>(new Set());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");

  const allSelected = selected.size === ALL.length;
  const exportCount = [...selected].reduce(
    (sum, group) => sum + counts[group],
    0,
  );

  /** Pre-select from the current filter when opening. Block closing while exporting. */
  const onOpenChange = (next: boolean) => {
    if (busy) return;
    if (next) setSelected(new Set(filter === "all" ? ALL : [filter]));
    setOpen(next);
  };

  const toggle = (group: ExportGroup) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(ALL));

  const onExport = async () => {
    setBusy(true);
    try {
      const n = await exportGroups(selected, (done, total) =>
        setProgress(`${done.toLocaleString()}/${total.toLocaleString()}`),
      );
      setOpen(false);
      toast({
        message: `Exported ${n.toLocaleString()} photos`,
        type: "success",
        duration: 3000,
        position: "bottom-center",
      });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        console.error(e);
        toast({
          message: "Export failed",
          type: "error",
          position: "bottom-center",
        });
      }
    } finally {
      setBusy(false);
      setProgress("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger
        variant="secondary"
        size="small"
        disabled={!canExport}
        title={canExport ? undefined : "Export needs Chrome or Edge"}
      >
        Export
      </Dialog.Trigger>

      {createPortal(
        <>
          <Dialog.Overlay />
          <Dialog.Content
            aria-label="Export photos"
            __unsafeClassName={[
              // Fit narrow screens: 1rem gap on each side, tighter padding,
              // and scroll inside the modal if the screen is short.
              "[--dialog-width:28rem]",
              "[--dialog-max-width:calc(100vw-2rem)]",
              "[--dialog-padding:16px]",
              "sm:[--dialog-padding:20px]",
              "max-h-[85dvh] overflow-y-auto",
            ].join(" ")}
          >
            <Dialog.Close aria-label="Close" disabled={busy}>
              ✕
            </Dialog.Close>

            {/* pr-8 keeps the title clear of the close button. */}
            <div className="pr-8">
              <Typography as="h2" variant="subtitle1" weight="semibold">
                Export photos
              </Typography>
              <Typography variant="body2" color="secondary">
                Pick one or more groups to copy into a folder.
              </Typography>
            </div>

            {/* One column on phones so labels like "Unmarked · 1,234" don't wrap. */}
            <div className="mt-4 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {GROUPS.map((group) => {
                const on = selected.has(group.value);
                return (
                  <Button
                    key={group.value}
                    variant={on ? "primary" : "outline"}
                    aria-pressed={on}
                    disabled={busy}
                    onClick={() => toggle(group.value)}
                  >
                    {group.label} · {counts[group.value].toLocaleString()}
                  </Button>
                );
              })}
              <Button
                variant={allSelected ? "primary" : "outline"}
                aria-pressed={allSelected}
                disabled={busy}
                onClick={toggleAll}
              >
                All · {counts.all.toLocaleString()}
              </Button>
            </div>

            {/* Phones: full-width buttons stacked, main action on top.
                Larger screens: side by side on the right. */}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end *:max-sm:w-full">
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button disabled={busy || exportCount === 0} onClick={onExport}>
                {busy
                  ? `Exporting ${progress}…`
                  : `Export ${exportCount.toLocaleString()}`}
              </Button>
            </div>
          </Dialog.Content>
        </>,
        document.body,
      )}
    </Dialog>
  );
}
