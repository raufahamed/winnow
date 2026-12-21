import { clearThumbnails } from "../lib/thumbnail";
import type { Photo, Status } from "../types";
import { usePhotoStore } from "./usePhotoStore";

export const setPhotos = (photos: Photo[]) => {
  clearThumbnails();
  usePhotoStore.setState({ photos });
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
