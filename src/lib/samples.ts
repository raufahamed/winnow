import { setPhotos } from "../store/actions";
import { endImport, startImport } from "../store/usePerfStore";
import type { Photo } from "../types";
import { multiplyPhotos } from "./photos";

// Built-in sample photos, so visitors can try the app without their own folder.
// The files live in public/samples/, which Vite serves as-is (no bundling).
// List them by hand: the browser can't list a folder on the server.
const SAMPLE_FILES = [
  "01_Kampen_stadsbrug._10-01-2022._actm._02.jpg",
  "02_Chalkhill_blue_butterflies_Polyommatus_coridon_mating_1.jpg",
  "03_Roughtail_rock_agama_Stellagama_stellio_brachydactyla_.jpg",
  "04_Black_Francolin_in_Tal_Chhapar_Sanctuary_November_2025_by_Tisha_Mukherjee_01.jpg",
  "05_Bloemknop_van_een_blauwe_knoop_Succisa_pratensis_._29-08-2023._d.j.b_.jpg",
  "06_Bloemknop_van_een_Agapanthus_White_Heaven_._18-07-2023._d.j.b_02.jpg",
  "07_Duck-billed_platypus_Ornithorhynchus_anatinus_Scottsdale.jpg",
  "08_Chestnut-naped_antpitta_Grallaria_nuchalis_ruficeps_Las_Tangaras.jpg",
  "09_Kleine_kaaszwam_Skeletocutis_nivea_._07-01-2022._d.j.b_.jpg",
  "10_Bloem_van_een_Astrantia_major_Roma_._24-06-2021_actm._01.jpg",
  "11_Adenium_Seed_Pappus_Black_Uthandi_Aug21_D72_20862.jpg",
  "12_Rear_NW_Basilica_Francesco_Assisi_Sep23_A7C_07913.jpg",
  "13_Harlingen._Sint-Michaelkerk._Hoofdaltaar._HDR._12-07-2021._d.j.b_02.jpg",
  "14_Munich_subway_station_Hasenbergl_2.jpg",
  "15_Pointe_Saint_Mathieu_-_Phare.jpg",
  "16_Twee_tere_paddenstoelen._06-11-2024._d.j.b_.jpg",
  "17_View_of_Otrobanda_Willemstad_Curacao_-_February_2020.jpg",
  "18_Scarlet_macaw_Ara_macao_cyanopterus_Copan.jpg",
  "19_Mariakerk_Wierum_10-07-2023._d.j.b_04.jpg",
  "20_Hohenzollernbrucke_Koln.jpg",
  "21_ESO_dsc5648-cc.jpg",
  "22_ESO_img_6664-cc.jpg",
  "23_ESO__d5a0110-cc.jpg",
  "24_ESO_img_1508.jpg",
  "25_ESO_beletsky-paranal-17-cc.jpg",
  "26_ESO_beletsky-paranal-10-cc.jpg",
  "27_ESO_dsc2707-cc.jpg",
  "28_ESO_pan-paranal-landsc-hh.jpg",
  "29_ESO_brammer_night_eq.jpg",
  "30_ESO_p5145148-cc.jpg",
];

// BASE_URL keeps the paths working if the app is deployed under a sub-path
// (e.g. https://user.github.io/winnow/).
const sampleUrl = (name: string) =>
  `${import.meta.env.BASE_URL}samples/${encodeURIComponent(name)}`;

// Downloaded once, then reused: clicking another sample button (or the same
// one again) doesn't download everything a second time.
let downloaded: Photo[] | null = null;

async function downloadSamples(onProgress: (done: number, total: number) => void) {
  if (downloaded) return downloaded;

  let done = 0;
  const photos = await Promise.all(
    SAMPLE_FILES.map(async (name): Promise<Photo> => {
      const res = await fetch(sampleUrl(name));
      if (!res.ok) throw new Error(`Couldn't load ${name} (${res.status})`);

      // Turn the download into a real File, the same thing the folder picker
      // gives us. The rest of the app (workers, grid, export) can't tell the
      // difference.
      const file = new File([await res.blob()], name, { type: "image/jpeg" });
      onProgress(++done, SAMPLE_FILES.length);

      // The "samples/" prefix keeps sample marks separate from marks on
      // your own photos (marks are saved by id).
      const path = `samples/${name}`;
      return { id: path, file, name, path };
    }),
  );

  downloaded = photos;
  return photos;
}

/**
 * Loads the sample photos into the grid, each repeated `times` times
 * (times = 100 turns 30 photos into 3,000 for a stress test).
 */
export async function loadSamples(
  times: number,
  onProgress: (done: number, total: number) => void,
) {
  const samples = await downloadSamples(onProgress);

  // Start the perf stopwatch only now, after the download, so the perf modal
  // measures the app and not your internet speed.
  startImport();
  const photos = multiplyPhotos(samples, times);
  setPhotos(photos);
  endImport(photos.length);

  return photos.length;
}

export const SAMPLE_COUNT = SAMPLE_FILES.length;
