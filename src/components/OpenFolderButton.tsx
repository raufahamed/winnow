import type { ChangeEvent } from "react";
import { setPhotos } from "../store/actions";
import {
  filesToPhotos,
  isSupportedImage,
  multiplyPhotos,
} from "../lib/photos";
import { toast } from "pure-raw-ui";
import { endImport, startImport } from "../store/usePerfStore";

export function OpenFolderButton() {
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;

    // Count what we can't show (RAW, HEIC, sidecars...) so we can say so.
    const supported = Array.from(files).filter(isSupportedImage).length;
    const skipped = files.length - supported;

    // Nothing usable: keep the current photos and tell the user why.
    if (supported === 0) {
      toast({
        message:
          "No supported images found. Only JPEG, PNG and WebP work for now (RAW isn't supported yet).",
        type: "error",
        duration: 5000,
        position: "bottom-center",
      });
      e.target.value = "";
      return;
    }

    // Start the perf stopwatch (and reset the numbers from the last import).
    startImport();

    //  to just test we are doing this
    const stress = Number(
      new URLSearchParams(location.search).get("stress") ?? 1,
    );
    const photos = multiplyPhotos(filesToPhotos(files), stress);
    setPhotos(photos);

    // Stop the stopwatch: this is how long reading and sorting the files took.
    endImport(photos.length);
    toast(
      skipped > 0
        ? {
            message: `Imported ${supported} images. Skipped ${skipped} unsupported ${
              skipped === 1 ? "file" : "files"
            } (RAW isn't supported yet).`,
            type: "warning",
            duration: 5000,
            position: "bottom-center",
          }
        : {
            message: "imported the images successfully!!",
            type: "success",
            duration: 3000,
            position: "bottom-center",
          },
    );
    e.target.value = "";
  }

  return (
    <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-zinc-100 px-2.5 py-2 text-sm font-medium text-zinc-900 shadow-sm transition-colors hover:bg-white focus-within:ring-2 focus-within:ring-emerald-400 focus-within:ring-offset-2 focus-within:ring-offset-zinc-950 sm:px-3.5">
      <svg
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
        className="size-4"
      >
        <path d="M2 5.5A1.5 1.5 0 0 1 3.5 4h4.38a1.5 1.5 0 0 1 1.06.44L10.5 6h6A1.5 1.5 0 0 1 18 7.5v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 14.5v-9Z" />
      </svg>
      <span className="sr-only sm:not-sr-only">Open folder</span>
      <input
        type="file"
        multiple
        className="sr-only"
        ref={(el) => {
          if (el) el.webkitdirectory = true;
        }}
        onChange={handleChange}
      />
    </label>
  );
}
