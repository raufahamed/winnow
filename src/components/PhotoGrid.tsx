import { useVirtualizer } from "@tanstack/react-virtual";
import { Skeleton, Typography } from "pure-raw-ui";
import { useEffect, useRef, type MouseEvent } from "react";
import { useElementWidth } from "../hooks/useElementWidth";
import { usePhotoStore } from "../store/usePhotoStore";
import type { Photo, Status } from "../types";

const MIN_TILE = 160;
const MAX_COLUMNS = 5;
const GAP = 4;
const PADDING = 4;

import { useThumbnail } from "../hooks/useThumbnail";
import { useCullKeys } from "../hooks/useCullKey";
import { markAndAdvance, setFocus } from "../store/actions";
import { selectVisiblePhotos } from "../store/selector";
import { EmptyState } from "./EmptyState";

function Thumb({ photo }: { photo: Photo }) {
  const url = useThumbnail(photo);

  if (!url) {
    return (
      <div className="absolute inset-0 flex [--skeleton-background:var(--color-zinc-800)] [--skeleton-wave-highlight:var(--color-zinc-700)]">
        <Skeleton
          variant="rectangular"
          animation="wave"
          width="100%"
          height="100%"
        />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt=""
      decoding="async"
      className="h-full w-full object-cover"
    />
  );
}

function PhotoTile({ photo, index }: { photo: Photo; index: number }) {
  const isFocused = usePhotoStore((state) => state.focusedIndex === index);
  const status = usePhotoStore((state) => state.statuses)[photo.id];

  // Same as pressing P / X (useCullKeys): focus this tile, mark it, move on.
  // stopPropagation so the tile's own onClick doesn't pull focus back here.
  const mark = (e: MouseEvent, next: Status) => {
    e.stopPropagation();
    setFocus(index);
    markAndAdvance(next);
  };

  let statusClass = "bg-zinc-400";

  if (status === "pick") {
    statusClass = "bg-green-500";
  } else if (status === "reject") {
    statusClass = "bg-red-500";
  }

  return (
    <div
      // Marker so the perf modal can count how many tiles are really rendered.
      data-tile
      onClick={() => setFocus(index)}
      className={`group flex aspect-square flex-col gap-2 overflow-hidden rounded bg-zinc-900 p-2 transition-colors duration-150 hover:bg-zinc-800  ${isFocused ? "ring-2 ring-zinc-500 ring-inset" : ""}`}
    >
      <Typography
        variant="caption"
        weight="medium"
        color="tertiary"
        __unsafeClassName="truncate"
      >
        {photo.name}
      </Typography>

      <div className="relative min-h-0 flex-1">
        <Thumb photo={photo} />
      </div>
      {/* Status bar. On phone-size screens (no P / X keys) it gets ✕ and ✓. */}
      <div className="flex w-3/4 shrink-0 items-center gap-2 self-center max-sm:w-full">
        <button
          type="button"
          aria-label="Reject"
          onClick={(e) => mark(e, "reject")}
          className="hidden size-6 place-items-center rounded-full bg-zinc-800 text-xs font-bold text-red-400 max-sm:grid!"
        >
          ✕
        </button>
        <div
          className={`h-1 flex-1 shrink-0  rounded-full transition-colors ${statusClass}`}
        />
        <button
          type="button"
          aria-label="Pick"
          onClick={(e) => mark(e, "pick")}
          className="hidden size-6 place-items-center rounded-full bg-zinc-800 text-xs font-bold text-green-400 max-sm:grid!"
        >
          ✓
        </button>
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
  // Capped at MAX_COLUMNS so big screens get larger tiles instead of more of them.
  const columns = Math.min(
    MAX_COLUMNS,
    Math.max(1, Math.floor((innerWidth + GAP) / (MIN_TILE + GAP))),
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

  // enable keyboard shortcuts
  useCullKeys(columns);

  // when the cursor moves , scroll its row into view
  // subscribe() runs outside react -> the grid does not re-render on every keypress
  useEffect(() => {
    // Listen to store changes without subscribing the component
    // to the entire state for rendering.
    return usePhotoStore.subscribe((state, prev) => {
      // Scroll to the top whenever the selected filter changes.
      if (state.filter !== prev.filter) {
        virtualizer.scrollToOffset(0);
        return;
      }
      // Avoid unnecessary scrolling if the focused index hasn't changed.
      if (state.focusedIndex === prev.focusedIndex) return;
      // Convert the focused photo index into its corresponding row index.
      const rowIndex = Math.floor(state.focusedIndex / columns);
      // Scroll to the row containing the focused photo.
      virtualizer.scrollToIndex(rowIndex);
    });
  }, [columns, virtualizer]);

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
                {rowPhotos.map((photo, index) => (
                  <PhotoTile
                    key={photo.id}
                    photo={photo}
                    index={start + index}
                  />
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
  const total = usePhotoStore((state) => state.photos).length;

  const photos = usePhotoStore(selectVisiblePhotos);

  if (total === 0) return <EmptyState />;

  if (photos.length === 0) {
    return (
      <div className="grid h-full place-items-center">
        <Typography variant="body2" color="secondary">
          No photos match this filter.
        </Typography>
      </div>
    );
  }
  return <VirtualGrid photos={photos} />;
}
