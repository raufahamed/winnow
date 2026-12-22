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
  // How long the worker took to decode + resize + encode (for the perf modal).
  ms?: number;
}

export interface PhotoState {
  photos: Photo[];
  statuses: Record<string, Status>;
  focusedIndex: number;
  filter: Filter;
}
