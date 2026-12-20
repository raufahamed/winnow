import { useVirtualizer } from "@tanstack/react-virtual";
import { Skeleton, Typography } from "pure-raw-ui";
import { useEffect, useRef, useState } from "react";
import { useElementWidth } from "../hooks/useElementWidth";
import { usePhotoStore } from "../store/usePhotoStore";
import type { Photo } from "../types";
import { OpenFolderButton } from "./OpenFolderButton";

const MIN_TILE = 160;
const GAP = 4;
const PADDING = 4;

function Thumb({ file }: { file: File }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;
    return () => {
      img.removeAttribute("src");
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 flex">
          <Skeleton
            variant="rectangular"
            animation="pulse"
            width="100%"
            height="100%"
          />
        </div>
      )}
      <img
        ref={imgRef}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`h-full w-full object-cover`}
      />
    </>
  );
}

function PhotoTile({ photo }: { photo: Photo }) {
  return (
    <div className="group flex aspect-square flex-col gap-2 overflow-hidden rounded bg-zinc-900 p-2 transition-colors duration-150 hover:bg-zinc-800">
      <Typography
        variant="caption"
        weight="medium"
        color="tertiary"
        __unsafeClassName="truncate"
      >
        {photo.name}
      </Typography>

      <div className="relative min-h-0 flex-1">
        <Thumb file={photo.file} />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="grid h-full place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center text-center">
        <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-zinc-900 ring-1 ring-zinc-800">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
            className="size-7 text-zinc-400"
          >
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <circle cx="9" cy="10" r="1.75" />
            <path d="m21 16-5-5-8 8" />
          </svg>
        </div>
        <Typography
          as="h2"
          variant="subtitle1"
          weight="semibold"
          color="tertiary"
        >
          Open a folder to start culling
        </Typography>
        <Typography
          variant="body2"
          color="secondary"
          __unsafeClassName="mt-1.5 mb-6"
        >
          Photos stay on your device. Nothing is uploaded.
        </Typography>
        <OpenFolderButton />
      </div>
    </div>
  );
}

function VirtualGrid({ photos }: { photos: Photo[] }) {
  "use no memo";
  const scrollRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(scrollRef);

  const innerWidth = Math.max(0, width - PADDING * 2);
  const columns = Math.max(
    1,
    Math.floor((innerWidth + GAP) / (MIN_TILE + GAP)),
  );
  const tileSize = (innerWidth - GAP * (columns - 1)) / columns;
  const rowCount = Math.ceil(photos.length / columns);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => tileSize + GAP,
    paddingStart: PADDING,
    paddingEnd: PADDING,
    overscan: 3,
  });

  useEffect(() => {
    virtualizer.measure();
  }, [tileSize, virtualizer]);

  return (
    <div ref={scrollRef} className="h-full overflow-auto">
      {width > 0 && (
        <div
          className="relative w-full"
          style={{ height: virtualizer.getTotalSize() }}
        >
          {virtualizer.getVirtualItems().map((row) => {
            const start = row.index * columns;
            const rowPhotos = photos.slice(start, start + columns);

            return (
              <div
                key={row.key}
                className="absolute top-0 grid"
                style={{
                  left: PADDING,
                  right: PADDING,
                  gap: GAP,
                  gridTemplateColumns: `repeat(${columns},minmax(0,1fr))`,
                  transform: `translateY(${row.start}px)`,
                }}
              >
                {rowPhotos.map((photo) => (
                  <PhotoTile key={photo.id} photo={photo} />
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PhotoGrid() {
  const photos = usePhotoStore((state) => state.photos);

  if (photos.length === 0) return <EmptyState />;

  return <VirtualGrid photos={photos} />;
}
