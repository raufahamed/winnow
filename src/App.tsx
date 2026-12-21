import { usePhotoStore } from "./store/usePhotoStore";
import { OpenFolderButton } from "./components/OpenFolderButton";
import { PhotoGrid } from "./components/PhotoGrid";
import { FilterMenu } from "./components/FilterMenu";
import { ToastContainer, Typography } from "pure-raw-ui";
import { selectVisiblePhotos } from "./store/selector";
import { ExportButton } from "./components/ExportButton";

function App() {
  const total = usePhotoStore((state) => state.photos.length);
  const visible = usePhotoStore((state) => selectVisiblePhotos(state).length);
  return (
    <div className="flex h-screen flex-col">
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between border-b border-zinc-800/80 bg-zinc-950/80 px-5 backdrop-blur">
        <div className="flex items-center gap-2">
          <h1 className="text-base font-semibold tracking-tight">
            Winnow/cull
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {total > 0 && (
            <>
              <span className="rounded-full bg-zinc-800/80 px-2.5 py-1 tabular-nums">
                <Typography
                  as="span"
                  variant="caption"
                  weight="medium"
                  color="inherit"
                >
                  {visible > 0
                    ? `${visible.toLocaleString()} photos`
                    : `${visible.toLocaleString()} photo`}
                </Typography>
              </span>
              <FilterMenu />
              <ExportButton />
            </>
          )}
          <OpenFolderButton />
        </div>
      </header>

      <main className="flex-1 overflow-auto">
        <PhotoGrid />
      </main>
      <ToastContainer />
    </div>
  );
}

export default App;
