import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

function renderPreviewHtml(config) {
  const renderColumn = (mode) => {
    const bg = mode === 'dark' ? '#0d1117' : '#ffffff';
    const fg = mode === 'dark' ? '#e6edf3' : '#1f2328';
    const border = mode === 'dark' ? '#30363d' : '#d0d7de';
    const projects = config.projects.slice(0, 4);
    const links = config.links.slice(0, 4);

    return `
      <section class="gh-frame" style="background:${bg};color:${fg};border:1px solid ${border};">
        <div class="gh-bar" style="border-bottom:1px solid ${border};">
          <span>${mode.toUpperCase()} MODE · GitHub README (896px)</span>
        </div>
        <div class="gh-readme">
          <img src="/profile/cards/header-${mode}.svg" width="100%" alt="Header" />
          <img src="/profile/cards/about-${mode}.svg" width="100%" alt="About" />
          <img src="/profile/cards/stack-${mode}.svg" width="100%" alt="Stack" />
          <div class="row-2">
            <img src="/profile/cards/stats-${mode}.svg" width="49%" alt="Stats" />
            <img src="/profile/cards/languages-${mode}.svg" width="49%" alt="Languages" />
          </div>
          <img src="/profile/cards/streak-${mode}.svg" width="100%" alt="Streak" />
          <img src="/profile/cards/projects-${mode}.svg" width="100%" alt="Projects heading" />
          <div class="row-2">
            <a href="${projects[0].url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-0-${mode}.svg" alt="${projects[0].name}" /></a>
            <a href="${projects[1].url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-1-${mode}.svg" alt="${projects[1].name}" /></a>
          </div>
          <div class="row-2">
            <a href="${projects[2].url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-2-${mode}.svg" alt="${projects[2].name}" /></a>
            <a href="${projects[3].url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-3-${mode}.svg" alt="${projects[3].name}" /></a>
          </div>
          <div class="row-4">
            ${links.map((l, i) => `<a href="${l.url}" target="_blank" rel="noreferrer"><img src="/profile/cards/link-${i}-${mode}.svg" alt="${l.label}" /></a>`).join('')}
          </div>
          <img src="/profile/cards/footer-${mode}.svg" width="100%" alt="Footer" />
        </div>
      </section>
    `;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GitHub Profile Cards Preview — ${config.username}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 16px 60px;
      background: #13111c;
      color: #f3effa;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .wrap {
      max-width: 920px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }
    .gh-frame {
      border-radius: 10px;
      overflow: hidden;
    }
    .gh-bar {
      padding: 10px 16px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
    }
    .gh-readme {
      max-width: 896px;
      margin: 0 auto;
      padding: 24px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .gh-readme img {
      display: block;
      height: auto;
    }
    .row-2 {
      display: flex;
      justify-content: space-between;
      gap: 2%;
    }
    .row-2 > a { width: 49%; display: block; }
    .row-2 > a > img { width: 100%; }
    .row-4 {
      display: flex;
      justify-content: space-between;
      gap: 2%;
    }
    .row-4 > a { width: 23.5%; display: block; }
    .row-4 > a > img { width: 100%; }
  </style>
</head>
<body>
  <div class="wrap">
    ${renderColumn('dark')}
    ${renderColumn('light')}
  </div>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath === '/' || reqPath === '/index.html') {
      const config = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf8'));
      res.writeHead(200, { 'Content-Type': MIME['.html'] });
      res.end(renderPreviewHtml(config));
      return;
    }

    const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(ROOT_DIR, safePath);
    if (!fullPath.startsWith(ROOT_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const data = await fs.readFile(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}/`);
});
