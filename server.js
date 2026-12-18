// Local preview with a private inbox. Run with node server.js (Node 20+).
const http = require('node:http');
const { readFile, mkdir, appendFile } = require('node:fs/promises');
const { homedir } = require('node:os');
const { join, extname } = require('node:path');

const inbox = process.env.ITC_INBOX || join(homedir(), '.itc-air');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

async function receive(req, res) {
  function reply(status) {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ accepted: status === 201 }));
  }
  if (req.method !== 'POST') return reply(405);
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415);
  if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) return reply(403);

  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 4096) return reply(413);
  }
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return reply(400);
  }
  const { name, phone, email, company = '', subject = '', consent } = data || {};
  if (![name, phone, email, company, subject].every(value => typeof value === 'string') ||
      name.length > 100 || !/^\p{L}+(?:[ '’‑-]\p{L}+)*$/u.test(name) ||
      !/^\+7 \(\d{3}\) \d{3} \d{2} \d{2}$/.test(phone) ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email) ||
      company.length > 180 || subject.length > 150 || consent !== 'on') return reply(422);

  const entry = { received: new Date(), name, phone, email, company, subject, consent: true };
  await mkdir(inbox, { recursive: true, mode: 0o700 });
  await appendFile(join(inbox, 'requests.jsonl'), JSON.stringify(entry) + '\n', { mode: 0o600 });
  reply(201);
}

async function notFound(res) {
  // Resolve links from the site root even when the missing URL is nested.
  const page = await readFile(join(__dirname, '404.html'), 'utf8').catch(() => 'Страница не найдена');
  res.writeHead(404, { 'Content-Type': types['.html'] });
  res.end(page.replace('<head>', '<head>\n  <base href="/">'));
}

const server = http.createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0];
    if (path === '/api/requests') return await receive(req, res);
    const file = path === '/' ? '/index.html' : path === '/405.html' ? '/privacy.html' : path;
    const isPage = /^\/(index|precision|commercial|multizone|split|privacy)\.html$/.test(file);
    const isAsset = /^\/assets\/(images|clients|icons|fonts)\/[\w-]+\.(png|webp|svg|woff2)$/.test(file);
    if (!['GET', 'HEAD'].includes(req.method) ||
        !(isPage || isAsset || file === '/style.css' || file === '/script.js' || file === '/menu.js')) {
      return notFound(res);
    }
    const contents = await readFile(join(__dirname, file));
    res.writeHead(200, { 'Content-Type': types[extname(file)] });
    res.end(contents);
  } catch (error) {
    if (error.code === 'ENOENT') return notFound(res);
    res.writeHead(500).end();
  }
});

server.listen(Number(process.env.PORT || 8080), '127.0.0.1', () => {
  console.log('ITC AIR  http://127.0.0.1:' + server.address().port);
});
