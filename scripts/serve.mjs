import './build.mjs';
import { createServer } from 'node:http';
import { readFileSync, readdirSync, watch, cpSync } from 'node:fs';

const types = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  xml: 'application/xml',
  txt: 'text/plain',
  png: 'image/png',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
};
const list = () =>
  new Set(readdirSync('dist', { recursive: true }).map((s) => '/' + s.replaceAll('\\', '/')));
let files = list();
if (process.env.npm_lifecycle_event === 'dev') {
  let pending;
  watch('public', { recursive: true }, () => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      cpSync('public', 'dist', { recursive: true });
      files = list();
    }, 100);
  });
}
const redirects = new Map(
  readFileSync('dist/_redirects', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split(' ')),
);
const port = Number(process.env.PORT || 4321);
createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (redirects.has(pathname)) return res.writeHead(301, { Location: redirects.get(pathname) }).end();
  if (files.has(pathname + '/index.html')) return res.writeHead(301, { Location: pathname + '/' }).end();
  const file = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
  const type = types[file.split('.').pop()];
  if (!type || !files.has(file))
    return res
      .writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
      .end(readFileSync('dist/404.html'));
  res.writeHead(200, { 'Content-Type': type }).end(readFileSync('dist' + file));
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
