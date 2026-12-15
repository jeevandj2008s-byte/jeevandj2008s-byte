import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAvatarGrid } from './lib/avatar.mjs';
import {
  renderAboutCard,
  renderFooterCard,
  renderHeaderCard,
  renderLanguagesCard,
  renderLinkCard,
  renderProjectCard,
  renderProjectsHeadingCard,
  renderStackCard,
  renderStatsCard,
  renderStreakCard,
} from './lib/cards.mjs';
import { getSampleGithubData } from './lib/sample-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const AVATAR_PATH = path.join(__dirname, 'avatar.jpg');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

async function loadGithubData(username) {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: false };
  } catch {
    return getSampleGithubData(username);
  }
}

function pictureTag(name, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img alt="${alt}" src="profile/cards/${name}-light.svg" width="${width}" />
</picture>`;
}

function buildReadme(config) {
  const projects = config.projects.slice(0, 4);
  const links = config.links.slice(0, 4);

  const projectLink = (p, i) =>
    `<a href="${p.url}">${pictureTag(`project-${i}`, `${p.name}: ${p.description}`, '49%')}</a>`;

  const linkButton = (l, i) =>
    `<a href="${l.url}">${pictureTag(`link-${i}`, `${l.label} profile link`, '23%')}</a>`;

  return `<div align="center">

${pictureTag('header', `${config.headerName} — ${config.role} in ${config.location}`, '100%')}

${pictureTag('about', `Git log timeline for ${config.username}`, '100%')}

${pictureTag('stack', `Tech stack: ${config.stack.join(', ')}`, '100%')}

<p>
${pictureTag('stats', `GitHub stats for ${config.username}`, '49%')}
${pictureTag('languages', `Top programming languages for ${config.username}`, '49%')}
</p>

${pictureTag('streak', `Contribution graph and streak stats for ${config.username}`, '100%')}

${pictureTag('projects', 'Pinned projects heading', '100%')}

<p>
${projectLink(projects[0], 0)}
${projectLink(projects[1], 1)}
</p>

<p>
${projectLink(projects[2], 2)}
${projectLink(projects[3], 3)}
</p>

<p>
${links.map((l, i) => linkButton(l, i)).join('\n')}
</p>

${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}

</div>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const data = await loadGithubData(config.username);
  const avatarGrid = await buildAvatarGrid(AVATAR_PATH, 40);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const modes = ['light', 'dark'];
  let count = 0;

  for (const mode of modes) {
    const palette = config.theme[mode];
    const outputs = [
      ['header', await renderHeaderCard({ config, avatarGrid, palette, mode })],
      ['about', await renderAboutCard({ config, palette })],
      ['stack', await renderStackCard({ config, palette })],
      ['stats', await renderStatsCard({ data, palette })],
      ['languages', await renderLanguagesCard({ data, palette })],
      ['streak', await renderStreakCard({ data, palette })],
      ['projects', await renderProjectsHeadingCard({ config, palette })],
      ...await Promise.all(
        config.projects.slice(0, 4).map(async (project, index) => [
          `project-${index}`,
          await renderProjectCard({ project, index, palette }),
        ])
      ),
      ...await Promise.all(
        config.links.slice(0, 4).map(async (link, index) => [
          `link-${index}`,
          await renderLinkCard({ link, index, palette }),
        ])
      ),
      ['footer', await renderFooterCard({ palette })],
    ];

    for (const [name, svg] of outputs) {
      await fs.writeFile(path.join(CARDS_DIR, `${name}-${mode}.svg`), svg, 'utf8');
      count++;
    }
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`Rendered ${count} SVG cards (${data.isSample ? 'sample data' : 'live GitHub data'}) and updated README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
