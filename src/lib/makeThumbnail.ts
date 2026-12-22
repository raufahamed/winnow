// Turns a photo file into a small JPEG thumbnail.
//
// Shared by the Web Worker (normal use) and the perf benchmark's main-thread
// run, so both do exactly the same work: same APIs, same size, same quality.
// Everything here (createImageBitmap, OffscreenCanvas) works in both places.

// Minimum length of the thumbnail's SHORT side, in pixels.
// Tiles are square and use object-cover, so the short side is what has to
// fill the tile. 640 covers a ~320px tile on a 2x (retina) screen and a
// ~640px tile on a 1x screen without upscaling.
const THUMB_SHORT_SIDE = 640;

export async function makeThumbnail(file: Blob): Promise<Blob> {
  // 1. Decode the original once, applying EXIF rotation, to learn its real size.
  const full = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });

  // 2. Scale so the short side is THUMB_SHORT_SIDE (never enlarge small images).
  const scale = Math.min(
    1,
    THUMB_SHORT_SIDE / Math.min(full.width, full.height),
  );
  const width = Math.round(full.width * scale);
  const height = Math.round(full.height * scale);

  // 3. Resize with the browser's best filter. Big downscales look much
  //    sharper with "high" than with "medium".
  const bitmap = await createImageBitmap(full, {
    resizeWidth: width,
    resizeHeight: height,
    resizeQuality: "high",
  });

  // Free the full-size decode right away: it can be ~100 MB for a 24 MP photo.
  full.close();

  // 4. Draw the resized bitmap onto an offscreen canvas (no DOM needed).
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
  bitmap.close();

  // 5. Encode as JPEG. 0.85 avoids visible compression blocks while keeping
  //    files small.
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 });
}
