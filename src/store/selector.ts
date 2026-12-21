import type { Filter, Photo, PhotoState, Status } from "../types";

const matches = (status: Status | undefined, filter: Filter) => {
  if (filter === "unmarked") {
    return !status;
  }

  return status === filter;
};

/**------------visible photos----------------- */

let visibleCache: {
  photos: Photo[];
  statuses: PhotoState["statuses"];
  filter: Filter;
  result: Photo[];
} | null = null;

/** the photos the grid should show for the current filter. */
export const selectVisiblePhotos = (s: PhotoState): Photo[] => {
  if (s.filter === "all") return s.photos; // fast path , same array

  if (
    visibleCache &&
    visibleCache.photos === s.photos &&
    visibleCache.statuses === s.statuses &&
    visibleCache.filter === s.filter
  ) {
    return visibleCache.result;
  }

  const result = s.photos.filter((photo) =>
    matches(s.statuses[photo.id], s.filter),
  );

  visibleCache = {
    photos: s.photos,
    statuses: s.statuses,
    filter: s.filter,
    result,
  };

  return result;
};

/**-------------counts-------------- */
export type Counts = Record<Filter, number>;

let countCache: {
  photos: Photo[];
  statuses: PhotoState["statuses"];
  result: Counts;
} | null = null;

export const selectCounts = (s: PhotoState): Counts => {
  if (
    countCache &&
    countCache.photos === s.photos &&
    countCache.statuses === s.statuses
  ) {
    return countCache.result;
  }

  let pick = 0,
    reject = 0;
  for (const photo of s.photos) {
    const status = s.statuses[photo.id];
    if (status === "pick") pick++;
    else if (status === "reject") reject++;
  }
  const all = s.photos.length;
  const result = { all, pick, reject, unmarked: all - pick - reject };

  countCache = { photos: s.photos, statuses: s.statuses, result };
  return result;
};
