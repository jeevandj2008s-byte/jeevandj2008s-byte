import * as simpleIcons from 'simple-icons';

const SLUG_MAP = {
  python: 'siPython',
  typescript: 'siTypescript',
  javascript: 'siJavascript',
  'c++': 'siCplusplus',
  cpp: 'siCplusplus',
  c: 'siC',
  react: 'siReact',
  'node.js': 'siNodedotjs',
  nodejs: 'siNodedotjs',
  fastapi: 'siFastapi',
  express: 'siExpress',
  'three.js': 'siThreedotjs',
  threejs: 'siThreedotjs',
  opencv: 'siOpencv',
  tensorflow: 'siTensorflow',
  'tensorflow.js': 'siTensorflow',
  numpy: 'siNumpy',
  pandas: 'siPandas',
  sqlite: 'siSqlite',
  vite: 'siVite',
  git: 'siGit',
  github: 'siGithub',
  instagram: 'siInstagram',
  linkedin: 'siLinkedin',
  docker: 'siDocker',
  linux: 'siLinux',
  tailwindcss: 'siTailwindcss',
  nextjs: 'siNextdotjs',
  'next.js': 'siNextdotjs',
};

const FALLBACK_LINE_ICONS = {
  linkedin: {
    isStroke: true,
    paths: [
      'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z',
      'M2 9h4v12H2z',
      'M4 4a2 2 0 1 0 0.001 0z',
    ],
  },
  email: {
    isStroke: true,
    paths: [
      'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z',
      'M22 6l-10 7L2 6',
    ],
  },
  default: {
    isStroke: true,
    paths: [
      'M12 2L2 7l10 5 10-5-10-5z',
      'M2 17l10 5 10-5',
      'M2 12l10 5 10-5',
    ],
  },
};

/**
 * Returns { paths: string[], isStroke: boolean } in a 24x24 viewBox.
 */
export function getIconData(name) {
  const key = name.trim().toLowerCase();
  const exportName = SLUG_MAP[key];
  if (exportName && simpleIcons[exportName]) {
    return {
      isStroke: false,
      paths: [simpleIcons[exportName].path],
    };
  }
  if (FALLBACK_LINE_ICONS[key]) {
    return FALLBACK_LINE_ICONS[key];
  }
  return FALLBACK_LINE_ICONS.default;
}

export function renderIconSvg(name, x, y, size, color) {
  const icon = getIconData(name);
  const scale = size / 24;
  if (icon.isStroke) {
    const paths = icon.paths
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
      )
      .join('');
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${paths}</g>`;
  }
  const paths = icon.paths.map((d) => `<path d="${d}" fill="${color}"/>`).join('');
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${paths}</g>`;
}
