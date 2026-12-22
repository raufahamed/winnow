import type { Photo } from "../types";

// Supported image extensions (case-insensitive).
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;

/** True if we can show this file (RAW, HEIC, etc. are not supported yet). */
export function isSupportedImage(file: File) {
  return IMAGE_EXT.test(file.name);
}

// Built once and reused for every comparison.
// numeric: true → "IMG_2" sorts before "IMG_10".
const byPath = new Intl.Collator(undefined, { numeric: true });

/**  Converts the selected files into Photo objects. */
export function filesToPhotos(files: FileList): Photo[] {
  return (
    Array.from(files)
      // Keep only files with supported image extensions.
      .filter(isSupportedImage)

      // Convert each File into our Photo object structure.
      .map((file) => {
        // Use the folder path if available; otherwise, use the filename.
        const path = file.webkitRelativePath || file.name;

        return {
          // Create a unique-looking ID using the path and file metadata.
          id: path,
          file,
          name: file.name,
          path,
        };
      })

      // Sort photos by path, using numeric sorting for filenames.
      .sort((a, b) => byPath.compare(a.path, b.path))
  );
}

/** for testing  */
export function multiplyPhotos(photos: Photo[], times: number): Photo[] {
  if (times <= 1) return photos;
  return Array.from({ length: times }, (_, i) =>
    photos.map((p) => ({ ...p, id: `${p.id}#${i}` })),
  ).flat();
}
