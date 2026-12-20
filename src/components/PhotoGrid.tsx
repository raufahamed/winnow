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

  // Reference to the scrollable container.
  const scrollRef = useRef<HTMLDivElement>(null);

  // Get the container's current width. Updates when the container resizes.
  const width = useElementWidth(scrollRef);

  // Remove left and right padding to get the actual space available for tiles.
  const innerWidth = Math.max(0, width - PADDING * 2);

  // Calculate how many columns can fit while keeping each tile at least MIN_TILE wide.
  // Add GAP because the number of gaps is always one less than the number of columns.
  const columns = Math.max(
    1,
    Math.floor((innerWidth + GAP) / (MIN_TILE + GAP)),
  );

  // Divide the remaining space equally between all columns after accounting for gaps.
  const tileSize = (innerWidth - GAP * (columns - 1)) / columns;

  // Calculate how many rows are needed to display all photos.
  // Math.ceil ensures the last row has enough space for any remaining photos.
  const rowCount = Math.ceil(photos.length / columns);

  // Configure TanStack Virtual to virtualize rows instead of individual photos.
  const virtualizer = useVirtualizer({
    count: rowCount,

    // Tell the virtualizer which element is responsible for scrolling.
    getScrollElement: () => scrollRef.current,

    // Tiles are square, so row height is tile width + vertical gap.
    estimateSize: () => tileSize + GAP,

    // Add spacing at the top and bottom of the virtual list.
    paddingStart: PADDING,
    paddingEnd: PADDING,

    // Render a few extra rows outside the visible area for smoother scrolling.
    overscan: 3,
  });

  // Recalculate row measurements whenever the tile size changes.
  // This is necessary because resizing the container can change tile dimensions.
  useEffect(() => {
    virtualizer.measure();
  }, [tileSize, virtualizer]);

  return (
    // Main scrollable container.
    <div ref={scrollRef} className="h-full overflow-auto">
      {/* Wait until the container width is measured before rendering the grid. */}
      {width > 0 && (
        // This container represents the full height of the grid,
        // even though only a small number of rows are actually rendered.
        <div
          className="relative w-full"
          style={{ height: virtualizer.getTotalSize() }}
        >
          {/* Get and render only the rows currently needed by the virtualizer. */}
          {virtualizer.getVirtualItems().map((row) => {
            // Find the first photo index belonging to this row.
            // Example: row 2 with 5 columns starts at photo index 10.
            const start = row.index * columns;

            // Extract only the photos that belong to this row.
            const rowPhotos = photos.slice(start, start + columns);

            return (
              <div
                key={row.key}
                className="absolute top-0 grid"
                style={{
                  // Keep the grid inside the left and right padding.
                  left: PADDING,
                  right: PADDING,

                  // Space between photo tiles.
                  gap: GAP,

                  // Create equal-width columns based on the calculated column count.
                  gridTemplateColumns: `repeat(${columns},minmax(0,1fr))`,

                  // Position this row at its calculated vertical position.
                  transform: `translateY(${row.start}px)`,
                }}
              >
                {/* Render the photo tiles belonging to this row. */}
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
