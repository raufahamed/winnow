import { useEffect, useState } from "react";
import type { Photo } from "../types";
import { getCachedThumbnail, requestThumbnail } from "../lib/thumbnail";

export function useThumbnail(photo: Photo) {
  const [url, setUrl] = useState(() => getCachedThumbnail(photo.id));

  useEffect(() => {
    if (url) return;
    return requestThumbnail(photo.id, photo.file, setUrl);
  }, [photo.id, photo.file, url]);

  return url;
}
