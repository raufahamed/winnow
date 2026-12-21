import { clearThumbnails } from "../lib/thumbnail";
import type { Photo, Status } from "../types";
import { usePhotoStore } from "./usePhotoStore";

export const setPhotos = (photos: Photo[]) => {
  clearThumbnails();
  usePhotoStore.setState({ photos, focusedIndex: 0 });
};

export const setStatus = (id: string, status: Status) => {
  usePhotoStore.setState((prevState) => ({
    statuses: { ...prevState.statuses, [id]: status },
  }));
};

export const clearStatus = (id: string) => {
  usePhotoStore.setState((prevState) => {
    const statuses = { ...prevState.statuses };
    delete statuses[id];
    return { statuses };
  });
};

/** Put the cursor on an exact index, kept inside the list. */
export const setFocus = (index: number) => {
  usePhotoStore.setState((state) => {
    if (state.photos.length === 0) return state;
    const last = state.photos.length - 1;
    return { focusedIndex: Math.min(Math.max(index, 0), last) };
  });
};

/** Move the cursor by a number of steps (+1 right, -columns up, ...). */
export const moveFocus = (delta: number) => {
  const focusedIndex = usePhotoStore.getState().focusedIndex;
  setFocus(focusedIndex + delta);
};

export const markFocused = (status: Status | null) => {
  const { photos, focusedIndex } = usePhotoStore.getState();

  const photo = photos[focusedIndex];
  if (!photo) return;

  if (status) setStatus(photo.id, status);
  else clearStatus(photo.id);
};
