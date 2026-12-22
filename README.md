# Winnow

A fast, keyboard-driven photo culling app that runs entirely in the browser. Open a folder of photos, mark each one as **picked** or **rejected**, then export the groups you want into subfolders.

Photos never leave your device: nothing is uploaded.

![Winnow demo](docs/winnow-demo.gif)

| Filter | Export | Mobile |
| --- | --- | --- |
| ![Filtering photos by mark](docs/winnow-filter.jpg) | ![Exporting groups to subfolders](docs/winnow-export.jpg) | ![Pick and reject buttons on mobile](docs/winnow-mobile.jpg) |

**Live demo:** https://raufahamed.github.io/winnow/

## Features

- **Open a whole folder:** JPEG, PNG and WebP, including subfolders, sorted naturally (`IMG_2` before `IMG_10`).
- **Handles thousands of photos:** the grid is virtualized, so only the rows on screen are rendered.
- **Off-thread thumbnails:** a pool of Web Workers decodes and resizes images, with caching and cancellation for tiles scrolled out of view.
- **Keyboard culling:** move with the arrow keys, mark with a single key, and jump to the next photo automatically.
- **Filters with live counts:** All / Picked / Rejected / Unmarked.
- **Export by group:** choose any mix of Picked, Rejected and Unmarked. Each group is copied into its own subfolder (`picked/`, `rejected/`, `unmarked/`) inside a folder you choose. Files are copied byte-for-byte, so EXIF data is kept.
- **Marks persist** across reloads.
- **Sample photos:** no folder handy? Load 30 built-in photos, or a 3,000-photo stress test (the same 30 repeated 100 times).
- **Touch friendly:** on small screens each tile gets its own Pick / Reject buttons, so you can cull without a keyboard.
- **Performance panel:** opens after every import and shows live numbers measured during it: files indexed, time to first thumbnail, average time per thumbnail, thumbnails made and worker pool size. A built-in benchmark runs the same 8 photos with and without workers to show the speed-up.

![Performance panel with import timings and the worker benchmark](docs/winnow-perf.png)

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `←` `→` | Previous / next photo |
| `↑` `↓` | Photo above / below |
| `Home` / `End` | First / last photo |
| `P` | Pick, then move to the next photo |
| `X` | Reject, then move to the next photo |
| `U` | Unmark |

Shortcuts are ignored while a menu or dialog is open, or while typing in a text field. The **Info** button in the header lists them inside the app.

## Browser support

| Feature | Chrome / Edge | Firefox / Safari |
| --- | --- | --- |
| Open, view, cull, filter | ✅ | ✅ |
| Export to folder | ✅ | ❌ (needs the File System Access API) |

## Getting started

Requires Node.js 20.19+ or 22.12+ (Vite 8).

```bash
npm install
npm run dev       # start the dev server at http://localhost:5173
npm run build     # type-check and build for production
npm run preview   # serve the production build
npm run lint      # run ESLint
```

## Deployment

Every push to `main` or `feat/load-and-grid` builds the app and deploys it to GitHub Pages ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)). Production builds are served under `/winnow/`. The dev server stays at `/`.

## Tech stack

React 19 (with React Compiler), TypeScript, Vite, Tailwind CSS v4, Zustand, TanStack Virtual and pure-raw-ui.

## Project structure

```
src/
  components/   UI: PhotoGrid, FilterMenu, ExportButton, OpenFolderButton,
                EmptyState, SampleButtons, InfoPopover, PerfModal
  hooks/        useCullKey (shortcuts), useThumbnail, useElementWidth
  lib/          photos (import), thumbnail (worker pool), makeThumbnail
                (shared decode/resize/encode), samples, benchmark, export
  store/        Zustand photo store, perf store, actions and memoized selectors
  workers/      thumbnail.worker.ts (runs makeThumbnail off the main thread)
public/
  samples/      the 30 built-in sample photos
```

## Roadmap

- Move persistence from localStorage to IndexedDB.

## Notes

- Photos are identified by their path inside the opened folder. Two different folders with the same name and the same file names will share marks.
- `?stress=N` in the URL duplicates the loaded photos N times, for performance testing.
- "Files indexed" in the performance panel measures different work depending on how you import. For **Open folder** it includes reading every file from the folder. For the **samples** the files are already downloaded, so it only covers building the list. A large folder therefore shows ~10–20 ms, while the samples show ~1 ms.
