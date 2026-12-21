import { usePhotoStore } from "../store/usePhotoStore";
import type { Photo, Status } from "../types";

export type ExportGroup = Status | "unmarked";

type DirPicker = (opts?: {
  mode?: "read" | "readwrite";
}) => Promise<FileSystemDirectoryHandle>;
const win = window as unknown as { showDirectoryPicker?: DirPicker };

/** false in Firefox/Safari → button disabled there. */
export const canExport = typeof win.showDirectoryPicker === "function";

/** Same filename twice → "IMG_001 (2).JPG". */
function uniqueName(name: string, used: Set<string>): string {
  let candidate = name;
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";

  for (let i = 2; used.has(candidate); i++) candidate = `${base} (${i})${ext}`;
  used.add(candidate);
  return candidate;
}

/** Subfolder name for each group. */
const FOLDER: Record<ExportGroup, string> = {
  pick: "picked",
  reject: "rejected",
  unmarked: "unmarked",
};
/** export the images according to the selected groups */
export async function exportGroups(
  groups: Set<ExportGroup>,
  onProgress: (done: number, total: number) => void,
): Promise<number> {
  const { photos, statuses } = usePhotoStore.getState();

  // Sort the selected photos into buckets: { pick: [...], reject: [...] }
  const buckets = new Map<ExportGroup, Photo[]>();
  for (const photo of photos) {
    const group = statuses[photo.id] ?? "unmarked";
    if (!groups.has(group)) continue; // group not selected → skip
    const list = buckets.get(group);
    if (list) list.push(photo);
    else buckets.set(group, [photo]);
  }

  const total = [...buckets.values()].reduce(
    (sum, list) => sum + list.length,
    0,
  );
  if (!win.showDirectoryPicker || total === 0) return 0;

  const root = await win.showDirectoryPicker({ mode: "readwrite" });

  let done = 0;
  for (const [group, list] of buckets) {
    // Create (or reuse) the subfolder, e.g. root/picked
    const dir = await root.getDirectoryHandle(FOLDER[group], { create: true });
    const used = new Set<string>(); // names are unique per subfolder

    for (const photo of list) {
      const handle = await dir.getFileHandle(uniqueName(photo.name, used), {
        create: true,
      });
      const writable = await handle.createWritable();
      await writable.write(photo.file);
      await writable.close();
      onProgress(++done, total);
    }
  }
  return done;
}
