import type { ThumbJob, ThumbResult } from "../types";

// Maximum width of the generated thumbnail.
// The original image may be several thousand pixels wide.
const THUMB_WIDTH = 400;

// Listen for messages sent from the main thread to this Web Worker.
self.onmessage = async (e: MessageEvent<ThumbJob>) => {
  // Extract the photo ID and original File from the received message.
  const { id, file } = e.data;

  try {
    // Decode the original image and create a smaller bitmap.
    // resizeWidth limits the thumbnail width to 400px.
    // resizeQuality controls the quality of the resizing operation.
    // imageOrientation respects the image's original orientation.
    const bitmap = await createImageBitmap(file, {
      resizeWidth: THUMB_WIDTH,
      resizeQuality: "medium",
      imageOrientation: "from-image",
    });

    // Create an offscreen canvas with the resized image dimensions.
    // This canvas works inside a Web Worker without needing the DOM.
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);

    // Get the 2D drawing context so we can draw the image onto the canvas.
    const ctx = canvas.getContext("2d");

    // Draw the resized bitmap onto the canvas, starting at coordinates (0, 0).
    ctx?.drawImage(bitmap, 0, 0);

    // Release the bitmap's graphics resources because we no longer need it.
    bitmap.close();

    // Convert the canvas contents into a compressed JPEG Blob.
    // Quality 0.75 controls the JPEG compression level.
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: 0.75,
    });

    // Send the generated thumbnail back to the main thread.
    // The ID helps identify which original photo this thumbnail belongs to.
    self.postMessage({ id, blob } satisfies ThumbResult);
  } catch (err) {
    // If thumbnail generation fails, send the error back to the main thread.
    self.postMessage({ id, error: String(err) } satisfies ThumbResult);
  }
};
