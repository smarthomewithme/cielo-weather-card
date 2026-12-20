// Bundles src/*.js in lexicographical order into a single zero-dependency ES module
// at dist/cielo-shwm-weather-card.js. Run via `npm run build` (`node build.mjs`).
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const srcDir = new URL("./src/", import.meta.url);
const files = readdirSync(srcDir).filter((f) => f.endsWith(".js")).sort();

let out = files
  .map((f) => `// ---- ${f} ----\n${readFileSync(new URL(f, srcDir), "utf8").trim()}\n`)
  .join("\n");
out = out.replaceAll("__VERSION__", pkg.version);

mkdirSync(new URL("./dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("./dist/cielo-shwm-weather-card.js", import.meta.url), out);
console.log(`dist/cielo-shwm-weather-card.js ${pkg.version} (${files.length} files, ${(out.length / 1024).toFixed(1)} KiB)`);
