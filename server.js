"use strict";
const http = require("node:http");
const {createReadStream} = require("node:fs");
const {join} = require("node:path");
const {readFile} = require("node:fs/promises");

const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/script1.js", ["script1.js", "text/javascript; charset=utf-8"]],
  ["/style1.css", ["style1.css", "text/css; charset=utf-8"]],
]);

function makeServer({ key, model, respond = fetch } = {}) {
  const enabled = !!key && /^[a-zA-Z0-9._-]{1,100}$/.test(model ?? "");
  let active = false;
  return http.createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const send = (code, obj) => {
      res.writeHead(code, {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});
      res.end(JSON.stringify(obj));
    };
    const host = req.headers.host ?? "";
    if (!/^(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(host)) return send(403, {error:"Loopback host required."});
    if (req.url === "/api/status" && req.method === "GET") return send(200, {liveAvailable:enabled});
    if (req.url === "/api/chat" && req.method === "POST") {
      if (req.headers.origin !== "http://" + host) return send(403, {error:"Same-origin request required."});
      if (!enabled) return send(503, {error:"Live chat is not configured."});
      if ((req.headers["content-type"] ?? "").split(";")[0].trim() !== "application/json") return send(415, {error:"JSON required."});
      if (active) return send(429, {error:"A reply is already in progress."});
      active = true;
      try {
        const chunks = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 24_000) {
            res.setHeader("Connection","close");
            return send(413, {error:"Message payload too large."});
          }
          chunks.push(chunk);
        }
        let message;
        try { message = JSON.parse(Buffer.concat(chunks).toString("utf8"))?.message; } catch {}
        if (typeof message !== "string" || !message.trim() || message.length > 4000) {
          return send(400, {error:"Message must be 1–4000 characters."});
        }
        const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";
        const result = await respond(endpoint, {
          method:"POST", headers:{"Content-Type":"application/json","x-goog-api-key":key},
          signal:AbortSignal.timeout(15000), redirect:"error",
          body:JSON.stringify({contents:[{parts:[{text:message.trim()}]}],generationConfig:{maxOutputTokens:1024}}),
        });
        if (!result.ok) return send(502, {error:"Gemini did not return a reply."});
        const data = await result.json();
        const reply = data.candidates?.[0]?.content?.parts?.filter(p => !p.thought && typeof p.text === "string").map(p => p.text).join("\n");
        if (!reply) return send(502, {error:"Gemini did not return a reply."});
        return send(200, {reply});
      } catch {
        if (!res.headersSent && !res.destroyed) return send(502, {error:"Live chat temporarily unavailable."});
      } finally {
        active = false;
      }
    }
    if (enabled && req.method === "GET" && ["/", "/index.html"].includes(req.url)) {
      try {
        const html = await readFile(join(__dirname,"public","index.html"),"utf8");
        const adapted = html.replace('<script defer src="/script1.js"></script>',
          '<script defer src="/local-live.js"></script><script defer src="/script1.js"></script>');
        res.writeHead(200, {"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});
        return res.end(adapted);
      } catch {
        return send(500, {error:"Could not read page."});
      }
    }
    if (enabled && req.method === "GET" && req.url === "/local-live.js") {
      res.writeHead(200, {"Content-Type":"text/javascript; charset=utf-8","Cache-Control":"no-store"});
      return createReadStream(join(__dirname,"local-live.js")).pipe(res);
    }
    const file = req.method === "GET" && files.get(req.url);
    if (!file) return send(404, {error:"Page not found."});
    const stream = createReadStream(join(__dirname,"public",file[0]));
    stream.on("open", () => {res.writeHead(200, {"Content-Type":file[1]}); stream.pipe(res);});
    stream.on("error", () => {if (!res.headersSent) send(500,{error:"Could not read page."}); else res.destroy();});
  });
}
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  makeServer({key:process.env.GEMINI_API_KEY, model:process.env.GEMINI_MODEL})
    .listen(port,"127.0.0.1",() => console.log("Century’s GPT: http://127.0.0.1:" + port));
}
module.exports = { makeServer };
