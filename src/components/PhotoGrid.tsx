import { useEffect, useRef, useState } from "react";
import { usePhotoStore } from "../store/usePhotoStore";
import { OpenFolderButton } from "./OpenFolderButton";
import type { Photo } from "../types";
import { Skeleton, Typography } from "pure-raw-ui";

function Thumb({ file }: { file: File }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;
    return () => {
      img.removeAttribute("src");
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 flex">
          <Skeleton
            variant="rectangular"
            animation="pulse"
            width="100%"
            height="100%"
          />
        </div>
      )}
      <img
        ref={imgRef}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`h-full w-full object-cover`}
      />
    </>
  );
}

function PhotoTile({ photo }: { photo: Photo }) {
  return (
    <div className="group flex aspect-square flex-col gap-2 overflow-hidden rounded bg-zinc-900 p-2 transition-colors duration-150 hover:bg-zinc-800">
      <Typography
        variant="caption"
        weight="medium"
        color="tertiary"
        __unsafeClassName="truncate"
      >
        {photo.name}
      </Typography>

      <div className="relative min-h-0 flex-1">
        <Thumb file={photo.file} />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="grid h-full place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center text-center">
        <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-zinc-900 ring-1 ring-zinc-800">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
            className="size-7 text-zinc-400"
          >
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <circle cx="9" cy="10" r="1.75" />
            <path d="m21 16-5-5-8 8" />
          </svg>
        </div>
        <Typography
          as="h2"
          variant="subtitle1"
          weight="semibold"
          color="tertiary"
        >
          Open a folder to start culling
        </Typography>
        <Typography
          variant="body2"
          color="secondary"
          __unsafeClassName="mt-1.5 mb-6"
        >
          Photos stay on your device. Nothing is uploaded.
        </Typography>
        <OpenFolderButton />
      </div>
    </div>
  );
}

export function PhotoGrid() {
  const photos = usePhotoStore((state) => state.photos);

  if (photos.length === 0) return <EmptyState />;

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-1 p-1">
      {photos.map((photo) => (
        <PhotoTile key={photo.id} photo={photo} />
      ))}
    </div>
  );
}
