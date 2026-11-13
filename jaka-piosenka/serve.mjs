import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";

const port = Number(process.env.PORT || 5173);
const files = {
  "/": ["index.html", "text/html"],
  "/style.css": ["style.css", "text/css"],
  "/game.js": ["game.js", "text/javascript"],
  "/songs.js": ["songs.js", "text/javascript"],
  "/polish.js": ["polish.js", "text/javascript"],
  "/record.svg": ["record.svg", "image/svg+xml"],
};

createServer(async (request, response) => {
  const file = files[(request.url ?? "").split("?")[0]];
  if (!file || !["GET", "HEAD"].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(`./dist/${file[0]}`, import.meta.url));
    response.writeHead(200, { "Content-Type": `${file[1]}; charset=utf-8` });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(500).end();
  }
}).listen(port, "0.0.0.0", () => {
  console.log(`Komputer: http://localhost:${port}/`);
  for (const address of Object.values(networkInterfaces()).flat()) {
    if (address.family === "IPv4" && !address.internal) {
      console.log(`Telefon w tej samej sieci: http://${address.address}:${port}/`);
    }
  }
});
