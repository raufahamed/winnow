import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PhotoState } from "../types";

export const usePhotoStore = create<PhotoState>()(
  persist(
    (): PhotoState => ({
      photos: [],
      statuses: {},
      focusedIndex: 0,
      filter: "all",
    }),
    {
      name: "cull-store",
      version: 1,
      partialize: (state) => ({ statuses: state.statuses }),
    },
  ),
);
