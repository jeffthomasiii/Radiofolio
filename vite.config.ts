import { viteSingleFile } from "vite-plugin-singlefile";
export default {
  root: "src",
  build: { outDir: "../dist", emptyOutDir: true },
  plugins: [viteSingleFile()],
};
