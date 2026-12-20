export type Status = "pick" | "reject";

export interface Photo {
  id: string;
  file: File;
  name: string;
  path: string;
}
