import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.argv[2] ?? '4173');
const publicFiles = new Set(['index.html', 'styles.css', 'content.js', 'script.js']);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};
const assetsPath = resolve(base, 'assets') + sep;

createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === '/favicon.ico') {
      response.writeHead(204).end();
      return;
    }
    const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
    const path = resolve(base, relative);
    const mime = types[extname(path).toLowerCase()];
    if (!mime || (!publicFiles.has(relative) && !path.startsWith(assetsPath))) {
      response.writeHead(404).end('File not found');
      return;
    }
    const metadata = await stat(path);
    if (!metadata.isFile()) {
      response.writeHead(404).end('File not found');
      return;
    }
    response.writeHead(200, { 'Content-Type': mime, 'Content-Length': metadata.size, 'Cache-Control': 'no-store' });
    if (request.method === 'HEAD') response.end();
    else createReadStream(path).on('error', () => response.destroy()).pipe(response);
  } catch (error) {
    const status = error instanceof URIError ? 400 : error.code === 'ENOENT' ? 404 : 500;
    response.writeHead(status).end();
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Portfolio preview is ready at http://127.0.0.1:${port}`);
});
