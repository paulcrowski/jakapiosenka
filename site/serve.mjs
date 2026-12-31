// Compatibility entry point: both classic and multiplayer use the same local Worker.
import {existsSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const cwd=fileURLToPath(new URL(".",import.meta.url));
if (!existsSync(new URL("./dist/server/wrangler.json",import.meta.url)) || !existsSync(new URL("./node_modules/wrangler/bin/wrangler.js",import.meta.url))) {
  console.error("Najpierw / First: npm ci && npm run build; następnie zainicjuj D1 zgodnie z README.");
  process.exit(1);
}
const result=spawnSync(process.execPath,["--import","./scripts/sites-env.mjs","./node_modules/wrangler/bin/wrangler.js","dev","--config","dist/server/wrangler.json","--local","--persist-to",".wrangler/state","--ip","127.0.0.1","--inspector-port","0"],{cwd,stdio:"inherit"});
if(result.error){console.error(result.error.message);process.exit(1)}
process.exit(result.status??1);
