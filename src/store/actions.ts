import { clearThumbnails } from "../lib/thumbnail";
import type { Filter, Photo, Status } from "../types";
import { selectVisiblePhotos } from "./selector";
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

export const setFilter = (filter: Filter) => {
  usePhotoStore.setState({ filter, focusedIndex: 0 });
};

/** Put the cursor on an exact index, kept inside the list. */
export const setFocus = (index: number) => {
  usePhotoStore.setState((state) => {
    const { length: count } = selectVisiblePhotos(state);

    if (count === 0) return { focusedIndex: 0 };

    const focusedIndex = Math.min(Math.max(index, 0), count - 1);

    return { focusedIndex };
  });
};

/** Move the cursor by a number of steps (+1 right, -columns up, ...). */
export const moveFocus = (delta: number) => {
  const focusedIndex = usePhotoStore.getState().focusedIndex;
  setFocus(focusedIndex + delta);
};

export const markFocused = (status: Status | null) => {
  const state = usePhotoStore.getState();
  const focusedIndex = usePhotoStore.getState().focusedIndex;
  const photo = selectVisiblePhotos(state)[focusedIndex];
  if (!photo) return;

  if (status) setStatus(photo.id, status);
  else clearStatus(photo.id);

  // The photo may have left the list (e.g. pressing U in "Picked"),
  // so pull the cursor back inside if it's now past the end.
  setFocus(focusedIndex);
};

/** Mark , then go to the next photo */
export const markAndAdvance = (status: Status) => {
  const before = selectVisiblePhotos(usePhotoStore.getState()).length;
  markFocused(status);
  const after = selectVisiblePhotos(usePhotoStore.getState()).length;

  //If the photo disappeared from the filtered list, the next photo has
  // already slid into the cursor's spot, so don't move.
  if (after === before) moveFocus(1);
};
