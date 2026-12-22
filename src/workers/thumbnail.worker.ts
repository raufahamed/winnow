import type { ThumbJob, ThumbResult } from "../types";

// Minimum length of the thumbnail's SHORT side, in pixels.
// Tiles are square and use object-cover, so the short side is what has to
// fill the tile. 640 covers a ~320px tile on a 2x (retina) screen and a
// ~640px tile on a 1x screen without upscaling.
const THUMB_SHORT_SIDE = 640;

// Listen for messages sent from the main thread to this Web Worker.
self.onmessage = async (e: MessageEvent<ThumbJob>) => {
  // Extract the photo ID and original File from the received message.
  const { id, file } = e.data;

  // Start a stopwatch: we report how long this photo took to the perf modal.
  const startedAt = performance.now();

  try {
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

    // Remember the original size before freeing it: the perf modal uses it to
    // show how much memory full-size images would need.
    const srcW = full.width;
    const srcH = full.height;

    // Free the full-size decode right away: it can be ~100 MB for a 24 MP photo.
    full.close();

    // Create an offscreen canvas with the resized image dimensions.
    // This canvas works inside a Web Worker without needing the DOM.
    const canvas = new OffscreenCanvas(width, height);

    // Draw the resized bitmap onto the canvas, starting at coordinates (0, 0).
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0);

    // Release the bitmap's graphics resources because we no longer need it.
    bitmap.close();

    // Convert the canvas contents into a compressed JPEG Blob.
    // 0.85 avoids visible compression blocks while keeping files small.
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: 0.85,
    });

    // Send the generated thumbnail back to the main thread.
    // The ID helps identify which original photo this thumbnail belongs to.
    // Stop the stopwatch and send the numbers along with the thumbnail.
    const stats = {
      ms: performance.now() - startedAt,
      srcW,
      srcH,
      w: width,
      h: height,
    };
    self.postMessage({ id, blob, stats } satisfies ThumbResult);
  } catch (err) {
    // If thumbnail generation fails, send the error back to the main thread.
    self.postMessage({ id, error: String(err) } satisfies ThumbResult);
  }
};
