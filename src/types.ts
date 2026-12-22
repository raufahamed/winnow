export type Status = "pick" | "reject";

export type Filter = "all" | "unmarked" | Status;

export interface Photo {
  id: string;
  file: File;
  name: string;
  path: string;
}

export interface ThumbJob {
  id: string;
  file: File;
}

export interface ThumbResult {
  id: string;
  blob?: Blob;
  error?: string;
  // Timing and size numbers measured inside the worker (for the perf modal).
  stats?: ThumbStats;
}

/** How long one thumbnail took, and how big the original and thumbnail were. */
export interface ThumbStats {
  ms: number; // time to decode + resize + encode one photo
  srcW: number; // original width in pixels
  srcH: number; // original height in pixels
  w: number; // thumbnail width
  h: number; // thumbnail height
}

export interface PhotoState {
  photos: Photo[];
  statuses: Record<string, Status>;
  focusedIndex: number;
  filter: Filter;
}
