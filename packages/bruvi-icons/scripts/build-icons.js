import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const svgDir = path.resolve(__dirname, "../assets/svg");
const outputFile = path.resolve(__dirname, "../src/icons-data.json");

const files = fs.readdirSync(svgDir).filter(f => f.endsWith(".svg"));
const iconsMap = {};

for (const file of files) {
  const name = path.basename(file, ".svg");
  const content = fs.readFileSync(path.join(svgDir, file), "utf-8");

  // Extract viewBox
  const viewBoxMatch = content.match(/viewBox="([^"]+)"/i);
  const viewBox = viewBoxMatch ? viewBoxMatch[1] : "0 0 24 24";

  // Extract inner SVG content
  const inner = content
    .replace(/<svg[^>]*>/i, "")
    .replace(/<\/svg>/i, "")
    .trim();

  // Kept as SVG attributes (stroke-width, stroke-linecap…): the markup is
  // injected as raw HTML, where React-style names (strokeWidth) are ignored
  // and every glyph falls back to a 1px, square-ended stroke.

  iconsMap[name] = {
    viewBox,
    innerHtml: inner
  };
}

fs.writeFileSync(outputFile, JSON.stringify(iconsMap, null, 2), "utf-8");
console.log(`Successfully built ${Object.keys(iconsMap).length} icons into icons-data.json`);

