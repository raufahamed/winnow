import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // GitHub Pages serves the site at https://raufahamed.github.io/winnow/,
  // so production builds need that prefix. The dev server stays at "/".
  base: command === "build" ? "/winnow/" : "/",
  plugins: [
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
}));
