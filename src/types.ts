export type Status = "pick" | "reject";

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
}
