import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, isAbsolute, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 4174);
const apiBase = process.env.STOREFRONT_API_BASE || 'http://localhost:8000/api';
let apiOrigin = "'self'";
try {
  apiOrigin = new URL(apiBase, `http://${host}:${port}`).origin;
} catch {
  process.stderr.write('STOREFRONT_API_BASE must be a valid URL or relative path.\n');
  process.exit(1);
}
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' https: http://localhost:8000 http://127.0.0.1:8000 data:",
    `connect-src 'self' ${apiOrigin} http://localhost:8000 http://127.0.0.1:8000`,
  ].join('; '),
};
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, {...securityHeaders, Allow: 'GET, HEAD'}).end('Method not allowed');
      return;
    }
    const url = new URL(request.url || '/', `http://${host}:${port}`);
    if (url.pathname === '/config.js') {
      const body = `window.STOREFRONT_API_BASE = ${JSON.stringify(apiBase)};`;
      response.writeHead(200, {
        ...securityHeaders,
        'Content-Type': 'text/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      response.end(request.method === 'HEAD' ? undefined : body);
      return;
    }
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = resolve(root, `.${pathname}`);
    const relativePath = relative(root, file);
    if (relativePath.startsWith('..') || isAbsolute(relativePath)) {
      response.writeHead(403, securityHeaders).end('Forbidden');
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, {
      ...securityHeaders,
      'Content-Type': mime[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': extname(file) === '.html' ? 'no-cache' : 'public, max-age=300',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404, {...securityHeaders, 'Content-Type': 'text/plain; charset=utf-8'}).end('Introuvable');
  }
}).listen(port, host, () => {
  process.stdout.write(`Boutique client disponible sur http://${host}:${port}\n`);
});
