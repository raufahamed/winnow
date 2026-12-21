import { create } from "zustand";
import type { Photo, Status } from "../types";
import { persist } from "zustand/middleware";

interface PhotoState {
  photos: Photo[];
  statuses: Record<string, Status>;
  focusedIndex: number;
}

export const usePhotoStore = create<PhotoState>()(
  persist(
    (): PhotoState => ({
      photos: [],
      statuses: {},
      focusedIndex: 0,
    }),
    {
      name: "cull-store",
      version: 1,
      partialize: (state) => ({ statuses: state.statuses }),
    },
  ),
);
