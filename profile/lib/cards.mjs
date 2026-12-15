import { renderIconSvg } from './icons.mjs';
import { textToPixelGrid } from './pixel-font.mjs';
import { deterministicHash, esc, wrapCardSvg } from './svg.mjs';

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays || []);
  let longest = 0;
  let longestStart = '';
  let longestEnd = '';
  let longestDates = new Set();

  let curRun = 0;
  let curStart = '';
  let curDates = [];

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (curRun === 0) curStart = day.date;
      curRun++;
      curDates.push(day.date);
      if (curRun > longest) {
        longest = curRun;
        longestStart = curStart;
        longestEnd = day.date;
        longestDates = new Set(curDates);
      }
    } else {
      curRun = 0;
      curStart = '';
      curDates = [];
    }
  }

  // Current streak: count backwards from last non-future day (allow today to be 0 if yesterday > 0)
  let current = 0;
  let currentStart = '';
  let currentEnd = '';
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) {
    idx--;
  }
  while (idx >= 0 && days[idx].contributionCount > 0) {
    if (current === 0) currentEnd = days[idx].date;
    currentStart = days[idx].date;
    current++;
    idx--;
  }

  const firstDate = days[0]?.date || '';
  const lastDate = days[days.length - 1]?.date || '';

  return {
    longest,
    longestRange: longest > 0 ? `${longestStart} .. ${longestEnd}` : 'No streak yet',
    longestDates,
    current,
    currentRange: current > 0 ? `${currentStart} .. ${currentEnd}` : 'No active streak',
    totalRange: firstDate && lastDate ? `${firstDate} .. ${lastDate}` : '',
  };
}

function sampleBadge(isSample, x, y, palette) {
  if (!isSample) return '';
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="4" fill="${palette.squares[1]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="48" y="15" text-anchor="middle" font-size="11" fill="${palette.secondaryText}">Sample data</text>
  </g>`;
}

// 1. HEADER CARD (1280x420)
export async function renderHeaderCard({ config, avatarGrid, palette, mode }) {
  const width = 1280;
  const height = 420;
  const isDark = mode === 'dark';

  // Left: 40x40 avatar grid
  const avStartX = 36;
  const avStartY = 30;
  const avStep = 9;
  const avSize = 7.6;
  const avRects = [];

  for (let y = 0; y < avatarGrid.length; y++) {
    for (let x = 0; x < avatarGrid[y].length; x++) {
      const rawShade = avatarGrid[y][x];
      const shadeIdx = rawShade === 0 ? 0 : isDark ? 7 - rawShade : rawShade;
      const fill = palette.avatarShades[shadeIdx] || palette.squares[0];
      const delay = ((x + y) * 0.015).toFixed(3);
      avRects.push(
        `<rect class="av-sq" x="${avStartX + x * avStep}" y="${avStartY + y * avStep}" width="${avSize}" height="${avSize}" rx="2" fill="${fill}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  // Right: 5x7 pixel font name on a 46x11 contribution-style grid
  const cols = 46;
  const rows = 11;
  const nameGrid = textToPixelGrid(config.headerName, cols, rows, 5, 2);
  const gStartX = 434;
  const gStartY = 44;
  const gStep = 17.6;
  const gSize = 14.4;
  const nameRects = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isName = nameGrid[r][c];
      const bgLevel = ((c * 7 + r * 13) % 11 === 0) ? 2 : ((c * 3 + r * 5) % 5 === 0 ? 1 : 0);
      const baseFill = palette.squares[bgLevel];
      const xPos = gStartX + c * gStep;
      const yPos = gStartY + r * gStep;

      if (isName) {
        const delay = (c * 0.028).toFixed(3);
        const sweepDelay = (c * 0.025).toFixed(3);
        nameRects.push(
          `<rect class="bg-sq" x="${xPos}" y="${yPos}" width="${gSize}" height="${gSize}" rx="3" fill="${baseFill}"/>` +
          `<rect class="nm-sq" x="${xPos}" y="${yPos}" width="${gSize}" height="${gSize}" rx="3" fill="${palette.squares[4]}" style="animation-delay:${delay}s"/>` +
          `<rect class="sw-sq" x="${xPos}" y="${yPos}" width="${gSize}" height="${gSize}" rx="3" fill="#ffffff" style="animation-delay:${sweepDelay}s"/>`
        );
      } else {
        nameRects.push(
          `<rect class="bg-sq" x="${xPos}" y="${yPos}" width="${gSize}" height="${gSize}" rx="3" fill="${baseFill}"/>`
        );
      }
    }
  }

  const roleText = config.role;
  const locText = config.location;
  const handleText = `@${config.username}`;

  const css = `
    .av-sq, .nm-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: popSq 12s ease-in-out infinite;
    }
    .sw-sq {
      opacity: 0;
      animation: sweepLight 12s ease-in-out infinite;
    }
    @keyframes popSq {
      0%, 66% { opacity: 1; transform: scale(1); }
      72%, 76% { opacity: 0.12; transform: scale(0.35); }
      83% { opacity: 1; transform: scale(1.1); }
      88%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes sweepLight {
      0%, 30% { opacity: 0; }
      35% { opacity: 0.65; }
      42%, 86% { opacity: 0; }
      90% { opacity: 0.7; }
      96%, 100% { opacity: 0; }
    }
  `;

  const body = `
    <g>${avRects.join('')}</g>
    <g>${nameRects.join('')}</g>
    <text x="434" y="286" font-size="23" font-weight="700" fill="${palette.text}">${esc(roleText)}</text>
    <g transform="translate(434, 314)">
      <rect x="0" y="3" width="12" height="12" rx="2" fill="${palette.squares[3]}"/>
      <rect x="4" y="7" width="4" height="4" rx="1" fill="${palette.card}"/>
      <text x="22" y="15" font-size="16" fill="${palette.secondaryText}">${esc(locText)}  •  ${esc(handleText)}</text>
    </g>
    <g transform="translate(434, 354)">
      <rect x="0" y="0" width="10" height="10" rx="2" fill="${palette.squares[1]}"/>
      <rect x="16" y="0" width="10" height="10" rx="2" fill="${palette.squares[2]}"/>
      <rect x="32" y="0" width="10" height="10" rx="2" fill="${palette.squares[3]}"/>
      <rect x="48" y="0" width="10" height="10" rx="2" fill="${palette.squares[4]}"/>
    </g>
  `;

  return wrapCardSvg({
    width,
    height,
    palette,
    css,
    body,
    textForFont: `${roleText}${locText}${handleText}• `,
  });
}

// 2. ABOUT CARD (git log --graph) (1280x245)
export async function renderAboutCard({ config, palette }) {
  const width = 1280;
  const height = 245;
  const commits = config.about.slice(0, 4);
  const startY = 74;
  const rowStep = 40;
  const lineLen = (commits.length - 1) * rowStep;

  let textForFont = 'git log --graph --oneline (HEAD -> main) ';
  const rowsSvg = commits.map((c, i) => {
    const y = startY + i * rowStep;
    const hash = deterministicHash(`${c.message}:${c.date}`);
    const headTag = i === 0 ? '(HEAD -> main)' : '';
    textForFont += hash + c.message + c.date + headTag;
    const delay = (i * 0.18).toFixed(2);
    const msgX = i === 0 ? 298 : 162;

    return `<g class="commit-row" style="animation-delay:${delay}s">
      <rect x="45" y="${y - 6}" width="12" height="12" rx="3" fill="${i === 0 ? palette.squares[4] : palette.squares[3]}"/>
      <text x="74" y="${y + 5}" font-size="14" font-weight="700" fill="${palette.squares[isDarkPalette(palette) ? 4 : 3]}">${hash}</text>
      ${i === 0 ? `<rect x="150" y="${y - 12}" width="134" height="22" rx="4" fill="${palette.squares[1]}" stroke="${palette.squares[3]}" stroke-width="1"/>
      <text x="217" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="600" fill="${palette.text}">(HEAD -&gt; main)</text>` : ''}
      <text x="${msgX}" y="${y + 5}" font-size="14" fill="${palette.text}">${esc(c.message)}</text>
      <text x="1240" y="${y + 5}" text-anchor="end" font-size="13" fill="${palette.secondaryText}">${esc(c.date)}</text>
    </g>`;
  }).join('');

  const css = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawLine 12s ease-in-out infinite;
    }
    .commit-row {
      animation: fadeRow 12s ease-in-out infinite;
    }
    @keyframes drawLine {
      0%, 66% { stroke-dashoffset: 0; }
      72%, 75% { stroke-dashoffset: ${lineLen}; }
      88%, 100% { stroke-dashoffset: 0; }
    }
    @keyframes fadeRow {
      0%, 66% { opacity: 1; transform: translateX(0); }
      72%, 76% { opacity: 0; transform: translateX(-10px); }
      84%, 100% { opacity: 1; transform: translateX(0); }
    }
  `;

  const body = `
    <text x="36" y="36" font-size="14" font-weight="700" fill="${palette.secondaryText}">$ git log --graph --oneline</text>
    <line class="branch-line" x1="51" y1="${startY}" x2="51" y2="${startY + lineLen}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rowsSvg}
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont });
}

function isDarkPalette(palette) {
  return palette.card.toLowerCase().startsWith('#0') || palette.card.toLowerCase().startsWith('#1');
}

// 3. STACK CARD (8 square tiles per row) (1280x270)
export async function renderStackCard({ config, palette }) {
  const width = 1280;
  const height = 270;
  const tools = config.stack.slice(0, 16);
  const cols = 8;
  const tileW = 136;
  const tileH = 82;
  const gap = 16;
  const startX = 40;
  const startY = 62;

  let textForFont = 'TECH STACK 0123456789 tools';
  const tiles = tools.map((name, i) => {
    textForFont += name;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (tileW + gap);
    const y = startY + row * (tileH + gap);
    const delay = (i * 0.06).toFixed(2);
    const iconSvg = renderIconSvg(name, x + tileW / 2 - 14, y + 14, 28, palette.squares[isDarkPalette(palette) ? 4 : 3]);

    return `<g class="stack-tile" style="animation-delay:${delay}s">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="8" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      ${iconSvg}
      <text x="${x + tileW / 2}" y="${y + 66}" text-anchor="middle" font-size="12" font-weight="600" fill="${palette.text}">${esc(name)}</text>
    </g>`;
  }).join('');

  const css = `
    .stack-tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: flipTile 12s ease-in-out infinite;
    }
    @keyframes flipTile {
      0%, 66% { opacity: 1; transform: scaleX(1); }
      72%, 76% { opacity: 0; transform: scaleX(0); }
      84%, 100% { opacity: 1; transform: scaleX(1); }
    }
  `;

  const body = `
    <text x="40" y="38" font-size="14" font-weight="700" fill="${palette.secondaryText}">TECH STACK</text>
    <text x="1240" y="38" text-anchor="end" font-size="13" fill="${palette.secondaryText}">${tools.length} tools</text>
    ${tiles}
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont });
}

// 4. STATS CARD (630x310, half width)
export async function renderStatsCard({ data, palette }) {
  const width = 630;
  const height = 310;
  const metrics = [
    { label: 'Commits', value: data.commits },
    { label: 'PRs', value: data.pullRequests },
    { label: 'Issues', value: data.issues },
    { label: 'Stars', value: data.stars },
    { label: 'Repos', value: data.repos },
  ];

  const maxLog = Math.log10(Math.max(...metrics.map((m) => m.value), 10) + 1);
  const baseY = 250;
  const blockSize = 15;
  const blockStep = 18;
  const colStep = 110;
  const startX = 68;

  let textForFont = 'GITHUB STATS Sample data ';
  const towersSvg = metrics.map((m, colIdx) => {
    const valStr = String(m.value);
    textForFont += m.label + valStr;
    const x = startX + colIdx * colStep;
    const ratio = Math.log10(m.value + 1) / maxLog;
    const blocks = Math.max(1, Math.min(9, Math.round(ratio * 9)));

    const blocksSvg = [];
    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * blockStep;
      const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((b + 1) / 9) * 4)));
      const delay = (colIdx * 0.1 + b * 0.045).toFixed(3);
      blocksSvg.push(
        `<rect class="stat-blk" x="${x}" y="${y}" width="44" height="${blockSize}" rx="3" fill="${palette.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`
      );
    }

    const numY = baseY - blocks * blockStep - 10;
    const numDelay = (colIdx * 0.1 + blocks * 0.045).toFixed(3);

    return `
      ${blocksSvg.join('')}
      <text class="stat-num" x="${x + 22}" y="${numY}" text-anchor="middle" font-size="15" font-weight="700" fill="${palette.text}" style="animation-delay:${numDelay}s">${valStr}</text>
      <text x="${x + 22}" y="276" text-anchor="middle" font-size="13" fill="${palette.secondaryText}">${esc(m.label)}</text>
    `;
  }).join('');

  const css = `
    .stat-blk {
      animation: dropBlock 12s ease-in-out infinite;
    }
    .stat-num {
      animation: fadeNum 12s ease-in-out infinite;
    }
    @keyframes dropBlock {
      0%, 66% { opacity: 1; transform: translateY(0); }
      72%, 76% { opacity: 0; transform: translateY(-22px); }
      84%, 100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeNum {
      0%, 66% { opacity: 1; }
      72%, 78% { opacity: 0; }
      86%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <text x="32" y="38" font-size="14" font-weight="700" fill="${palette.secondaryText}">GITHUB STATS</text>
    ${sampleBadge(data.isSample, 502, 20, palette)}
    ${towersSvg}
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont });
}

// 5. LANGUAGES CARD (630x310, half width, 10x10 grid = 1% per square)
export async function renderLanguagesCard({ data, palette }) {
  const width = 630;
  const height = 310;
  const langs = data.languages || [];
  const totalSize = langs.reduce((s, l) => s + l.size, 0) || 1;

  const top = langs.slice(0, 4);
  const restSize = langs.slice(4).reduce((s, l) => s + l.size, 0);
  const entries = top.map((l) => ({
    name: l.name,
    pct: Math.round((l.size / totalSize) * 100),
  }));
  if (restSize > 0) {
    entries.push({ name: 'Other', pct: Math.round((restSize / totalSize) * 100) });
  }

  // Normalize to sum to exactly 100 squares
  let sumPct = entries.reduce((s, e) => s + e.pct, 0);
  if (entries.length > 0 && sumPct !== 100) {
    entries[0].pct = Math.max(1, entries[0].pct + (100 - sumPct));
  }

  const langPalette = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    palette.secondaryText,
  ];

  const cells = [];
  entries.forEach((e, idx) => {
    const color = langPalette[idx % langPalette.length];
    for (let k = 0; k < e.pct && cells.length < 100; k++) {
      cells.push(color);
    }
  });
  while (cells.length < 100) {
    cells.push(palette.squares[0]);
  }

  const startX = 34;
  const startY = 68;
  const step = 21;
  const sqSize = 18;
  const gridSvg = cells.map((color, idx) => {
    const r = Math.floor(idx / 10);
    const c = idx % 10;
    const delay = (idx * 0.012).toFixed(3);
    return `<rect class="lang-sq" x="${startX + c * step}" y="${startY + r * step}" width="${sqSize}" height="${sqSize}" rx="3" fill="${color}" style="animation-delay:${delay}s"/>`;
  }).join('');

  let textForFont = 'LANGUAGES 0123456789% Sample data ';
  const legendSvg = entries.map((e, i) => {
    const ly = 88 + i * 38;
    const color = langPalette[i % langPalette.length];
    const pctStr = `${e.pct}%`;
    textForFont += e.name + pctStr;
    return `<g>
      <rect x="280" y="${ly - 12}" width="16" height="16" rx="3" fill="${color}"/>
      <text x="308" y="${ly}" font-size="15" font-weight="600" fill="${palette.text}">${esc(e.name)}</text>
      <text x="588" y="${ly}" text-anchor="end" font-size="14" fill="${palette.secondaryText}">${pctStr}</text>
    </g>`;
  }).join('');

  const css = `
    .lang-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: fillLang 12s ease-in-out infinite;
    }
    @keyframes fillLang {
      0%, 66% { opacity: 1; transform: scale(1); }
      72%, 76% { opacity: 0.1; transform: scale(0.3); }
      84%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  const body = `
    <text x="32" y="38" font-size="14" font-weight="700" fill="${palette.secondaryText}">LANGUAGES</text>
    ${sampleBadge(data.isSample, 502, 20, palette)}
    ${gridSvg}
    ${legendSvg}
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont });
}

// 6. STREAK CARD (1280x285)
export async function renderStreakCard({ data, palette }) {
  const width = 1280;
  const height = 285;
  const weeks = data.weeks || [];
  const streaks = computeStreaks(weeks);
  const maxCount = Math.max(1, ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));

  const startX = 36;
  const startY = 74;
  const step = 15;
  const sqSize = 12;
  const gridSvg = [];

  weeks.slice(-53).forEach((wk, wIdx) => {
    wk.contributionDays.forEach((day, dIdx) => {
      const count = day.contributionCount;
      let level = 0;
      if (count > 0) {
        level = Math.min(4, Math.max(1, Math.ceil((count / maxCount) * 4)));
      }
      const x = startX + wIdx * step;
      const y = startY + dIdx * step;
      const isLongest = streaks.longestDates.has(day.date);

      if (isLongest) {
        const delay = (wIdx * 0.02 + dIdx * 0.015).toFixed(3);
        gridSvg.push(
          `<rect class="streak-sq" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${palette.squares[4]}" style="animation-delay:${delay}s"/>`
        );
      } else {
        gridSvg.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${palette.squares[level]}"/>`
        );
      }
    });
  });

  const statsBlocks = [
    { label: 'Total Contributions', val: `${data.totalContributions}`, sub: streaks.totalRange },
    { label: 'Current Streak', val: `${streaks.current} days`, sub: streaks.currentRange },
    { label: 'Longest Streak', val: `${streaks.longest} days`, sub: streaks.longestRange },
  ];

  let textForFont = 'CONTRIBUTION STREAK Sample data 0123456789.- ';
  const rightSvg = statsBlocks.map((s, i) => {
    const sy = 76 + i * 66;
    textForFont += s.label + s.val + s.sub;
    return `<g>
      <text x="868" y="${sy}" font-size="13" fill="${palette.secondaryText}">${esc(s.label)}</text>
      <text x="1240" y="${sy}" text-anchor="end" font-size="20" font-weight="700" fill="${palette.text}">${esc(s.val)}</text>
      <text x="868" y="${sy + 20}" font-size="11" fill="${palette.secondaryText}">${esc(s.sub)}</text>
    </g>`;
  }).join('');

  const css = `
    .streak-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakGlow 12s ease-in-out infinite;
    }
    @keyframes streakGlow {
      0%, 66% { opacity: 1; transform: scale(1); }
      72%, 78% { opacity: 0.25; transform: scale(0.6); }
      85% { opacity: 1; transform: scale(1.2); }
      90%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  const body = `
    <text x="36" y="38" font-size="14" font-weight="700" fill="${palette.secondaryText}">CONTRIBUTION STREAK</text>
    ${sampleBadge(data.isSample, 1148, 20, palette)}
    ${gridSvg.join('')}
    <line x1="844" y1="64" x2="844" y2="254" stroke="${palette.border}" stroke-width="1"/>
    ${rightSvg}
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont });
}

// 7a. PROJECTS HEADING CARD (1280x60)
export async function renderProjectsHeadingCard({ config, palette }) {
  const width = 1280;
  const height = 60;
  const title = 'PINNED PROJECTS';
  const countText = `${config.projects.length} repositories`;

  const css = `
    .hdr-sq {
      animation: pulseHdr 12s ease-in-out infinite;
    }
    @keyframes pulseHdr {
      0%, 66% { opacity: 1; }
      72%, 76% { opacity: 0.25; }
      85%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <rect class="hdr-sq" x="36" y="22" width="16" height="16" rx="3" fill="${palette.squares[3]}"/>
    <text x="64" y="35" font-size="15" font-weight="700" fill="${palette.text}">${title}</text>
    <text x="1240" y="35" text-anchor="end" font-size="13" fill="${palette.secondaryText}">${countText}</text>
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont: title + countText });
}

// 7b. PROJECT CARD (630x190, half width)
export async function renderProjectCard({ project, index, palette }) {
  const width = 630;
  const height = 190;
  const lines = wrapText(project.description, 56).slice(0, 2);
  let textForFont = project.name + project.description + project.language + project.tags.join('');

  let tagX = 180;
  const tagsSvg = project.tags.slice(0, 3).map((tag, i) => {
    const tagW = tag.length * 8.5 + 22;
    const x = tagX;
    tagX += tagW + 10;
    const delay = (index * 0.1 + i * 0.08).toFixed(2);
    return `<g class="tag-pill" style="animation-delay:${delay}s">
      <rect x="${x}" y="138" width="${tagW}" height="24" rx="4" fill="${palette.squares[1]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${x + tagW / 2}" y="154" text-anchor="middle" font-size="11" font-weight="600" fill="${palette.text}">${esc(tag)}</text>
    </g>`;
  }).join('');

  const descSvg = lines.map((line, i) =>
    `<text x="32" y="${84 + i * 22}" font-size="14" fill="${palette.secondaryText}">${esc(line)}</text>`
  ).join('');

  const css = `
    .tag-pill {
      transform-box: fill-box;
      transform-origin: center;
      animation: popTag 12s ease-in-out infinite;
    }
    @keyframes popTag {
      0%, 66% { opacity: 1; transform: scale(1); }
      72%, 76% { opacity: 0; transform: scale(0.7); }
      84%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  const body = `
    <rect x="32" y="30" width="14" height="14" rx="3" fill="${palette.squares[3]}"/>
    <text x="56" y="42" font-size="17" font-weight="700" fill="${palette.text}">${esc(project.name)}</text>
    ${descSvg}
    <circle cx="38" cy="150" r="5" fill="${palette.squares[4]}"/>
    <text x="52" y="154" font-size="13" font-weight="600" fill="${palette.text}">${esc(project.language)}</text>
    ${tagsSvg}
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont });
}

// 8. LINK BUTTON CARD (300x84, 23% width)
export async function renderLinkCard({ link, index, palette }) {
  const width = 300;
  const height = 84;
  const iconSvg = renderIconSvg(link.icon, 26, 26, 32, palette.squares[isDarkPalette(palette) ? 4 : 3]);
  const delay = (index * 0.1).toFixed(2);

  const css = `
    .lnk-sq {
      animation: lnkPulse 12s ease-in-out infinite;
    }
    @keyframes lnkPulse {
      0%, 66% { opacity: 1; }
      72%, 76% { opacity: 0.2; }
      84%, 100% { opacity: 1; }
    }
  `;

  const body = `
    ${iconSvg}
    <text x="74" y="47" font-size="17" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
    <rect class="lnk-sq" x="258" y="35" width="14" height="14" rx="3" fill="${palette.squares[3]}" style="animation-delay:${delay}s"/>
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont: link.label });
}

// 9. FOOTER CARD (1280x96)
export async function renderFooterCard({ palette }) {
  const width = 1280;
  const height = 96;
  const leftText = '$ git push origin main';
  const rightText = 'Everything up-to-date';
  const blocks = 28;
  const startX = 320;
  const step = 24;

  const barSvg = Array.from({ length: blocks }, (_, i) => {
    const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((i + 1) / blocks) * 4)));
    const delay = (i * 0.035).toFixed(3);
    return `<rect class="ft-sq" x="${startX + i * step}" y="40" width="18" height="16" rx="3" fill="${palette.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`;
  }).join('');

  const css = `
    .ft-sq {
      animation: fillBar 12s ease-in-out infinite;
    }
    .ft-done {
      animation: showDone 12s ease-in-out infinite;
    }
    @keyframes fillBar {
      0%, 66% { opacity: 1; }
      70%, 75% { opacity: 0.12; }
      84%, 100% { opacity: 1; }
    }
    @keyframes showDone {
      0%, 66% { opacity: 1; }
      70%, 84% { opacity: 0; }
      90%, 100% { opacity: 1; }
    }
  `;

  const body = `
    <text x="36" y="53" font-size="14" font-weight="700" fill="${palette.text}">${leftText}</text>
    ${barSvg}
    <text class="ft-done" x="1244" y="53" text-anchor="end" font-size="14" font-weight="700" fill="${palette.squares[isDarkPalette(palette) ? 4 : 3]}">${rightText}</text>
  `;

  return wrapCardSvg({ width, height, palette, css, body, textForFont: leftText + rightText });
}
