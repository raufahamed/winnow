import { usePhotoStore } from "./store/usePhotoStore";
import { OpenFolderButton } from "./components/OpenFolderButton";
import { PhotoGrid } from "./components/PhotoGrid";
import { FilterMenu } from "./components/FilterMenu";
import { ToastContainer, Typography } from "pure-raw-ui";
import { selectVisiblePhotos } from "./store/selector";
import { ExportButton } from "./components/ExportButton";
import { InfoPopover } from "./components/InfoPopover";
import { PerfModal } from "./components/PerfModal";
import { MobileCullBar } from "./components/MobileCullBar";

function App() {
  const total = usePhotoStore((state) => state.photos.length);
  const visible = usePhotoStore((state) => selectVisiblePhotos(state).length);
  return (
    <div className="flex h-dvh flex-col">
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/80 px-3 backdrop-blur sm:px-5">
        <h1 className="min-w-0 truncate text-base font-semibold tracking-tight">
          Winnow<span className="max-sm:hidden">/cull</span>
        </h1>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {total > 0 && (
            <>
              <InfoPopover />
              {/* ⚡ button that opens the performance numbers for this import */}
              <PerfModal />

              <span className="whitespace-nowrap rounded-full bg-zinc-800/80 px-2.5 py-1 tabular-nums">
                <Typography
                  as="span"
                  variant="caption"
                  weight="medium"
                  color="inherit"
                >
                  {visible.toLocaleString()}
                  <span className="max-sm:hidden">
                    {visible === 1 ? " image" : " images"}
                  </span>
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
      {/* Pick / Reject buttons for phones (no keyboard there). */}
      {total > 0 && <MobileCullBar />}
      <ToastContainer />
    </div>
  );
}

export default App;
