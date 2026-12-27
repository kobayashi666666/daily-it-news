import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC_DIR = path.join(__dirname, "static");

export const ASSET_VERSION = "5";

const STATIC_FILES = ["app.css", "daily.js", "archive.js", "weekly.js"];

function readStatic(fileName) {
  return fs.readFileSync(path.join(STATIC_DIR, fileName), "utf8");
}

export function getAppCss() {
  return readStatic("app.css");
}

export function getDailyClientJs() {
  return readStatic("daily.js");
}

export function getArchiveClientJs() {
  return readStatic("archive.js");
}

export function getWeeklyClientJs() {
  return readStatic("weekly.js");
}

/**
 * Copy shared external CSS and JS assets from src/render/static/ into docs/assets/
 * so all generated pages share one cacheable stylesheet and clean client scripts.
 */
export function writeStaticAssets(docsDir) {
  const assetsDir = path.join(docsDir, "assets");
  fs.mkdirSync(assetsDir, { recursive: true });
  for (const fileName of STATIC_FILES) {
    fs.copyFileSync(path.join(STATIC_DIR, fileName), path.join(assetsDir, fileName));
  }
  return assetsDir;
}
