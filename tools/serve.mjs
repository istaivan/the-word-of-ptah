// serve.mjs — a tiny static server for live/ with the right MIME types
// (application/wasm, audio/ogg for .opus, text/javascript for modules).
//   node tools/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'live');
// WIRE: the MIME table below carries the previous game's house formats (.tld .doi .qoi .ndc .gld .doa
// .plt). Add this game's polyasset extensions here, or the browser will refuse to decode them; the
// generic types (html, js, mjs, json, wasm, opus, png, css) are house and stay.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.opus': 'audio/ogg', '.ogg': 'audio/ogg', '.png': 'image/png', '.css': 'text/css', '.stl': 'model/stl', '.dxf': 'image/vnd.dxf', '.plt': 'application/vnd.hp-hpgl', '.txt': 'text/plain', '.mid': 'audio/midi', '.tld': 'application/octet-stream', '.doi': 'application/octet-stream', '.qoi': 'image/qoi', '.ndc': 'application/octet-stream', '.gld': 'application/octet-stream', '.doa': 'application/octet-stream', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };

export function serve(port = 0) {
  const srv = http.createServer((req, res) => {
    let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); res.end('404 ' + rel); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(buf);
    });
  });
  return new Promise((resolve) => srv.listen(port, '127.0.0.1', () => resolve(srv)));
}

if (process.argv[1] && process.argv[1].endsWith('serve.mjs')) {
  const s = await serve(+process.argv[2] || 8123);
  console.log('serving live/ at http://127.0.0.1:' + s.address().port);
}
