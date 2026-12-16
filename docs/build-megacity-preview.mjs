// Run with a local esbuild CLI to refresh the double-clickable preview.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const cwd = fileURLToPath(new URL(".", import.meta.url));
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("megacity-terrain.html");
const start = html.indexOf('<script type="module">');
const end = html.indexOf("</script>", start);
if (start < 0 || end < 0) throw new Error("Missing Megacity viewer entry");
const js = execFileSync(
  process.env.ESBUILD_BINARY_PATH || "esbuild",
  ["megacity-viewer.js", "--bundle", "--format=iife", "--minify"],
  { cwd, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
);
writeFileSync(
  new URL("Megacity-Streets.html", import.meta.url),
  html.slice(0, start) +
    "<!--\n" +
    read("../map/vendor/LICENSE") +
    "-->\n<script>" +
    // The vendored shader templates contain trailing spaces on directive lines.
    js.replace(/[ \t]+$/gm, "").replaceAll(/<\/script/gi, "<\\/script") +
    html.slice(end),
);
