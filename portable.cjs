// Make the exported game usable via file:// without a running development server.
const fs = require("node:fs");
const html = fs.readFileSync("dist/index.html", "utf8");
const script = html.match(/<script src="(\/[^"]+\.js)" defer><\/script>/);
if (!script) throw Error("Unexpected Expo export");
const data = (file, type) =>
  "data:" +
  type +
  ";base64," +
  fs.readFileSync("dist" + file).toString("base64");
const js = fs
  .readFileSync("dist" + script[1], "utf8")
  .replace(/"([^"]*?\.wav)"/g, (original, path) =>
    path.startsWith("/assets/")
      ? JSON.stringify(data(path, "audio/wav"))
      : original,
  )
  .replace(/<\/script/gi, "<\\/script");
fs.mkdirSync("web-build", { recursive: true });
fs.writeFileSync(
  "web-build/index.html",
  html
    .replace('lang="en"', 'lang="ru"')
    .replace("/favicon.ico", data("/favicon.ico", "image/x-icon"))
    .replace(script[0], () => "<script>" + js + "</script>"),
);
