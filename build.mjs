// Strip TypeScript types (Node's built-in transformer) and write browser modules to public/js.
import { stripTypeScriptTypes } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
mkdirSync("public/js", { recursive: true });
for (const f of ["duplicates", "example", "page"]) {
  const js = stripTypeScriptTypes(readFileSync(`src/${f}.ts`, "utf8")).replace(/from "\.\/(\w+)\.ts"/g, 'from "./$1.js"');
  writeFileSync(`public/js/${f}.js`, js);
  console.log(`public/js/${f}.js`, js.length, "bytes");
}
