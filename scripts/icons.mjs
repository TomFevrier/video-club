#!/usr/bin/env node
// Draws the app icons (home screen, app launcher), not the favicons:
//   static/icons/icon-<size>.png       a rounded tile, for desktop installs and the manifest's "any" purpose
//   static/icons/maskable-<size>.png   the full square: Android cuts its own shape out of it, so the emblem stays
//                                      inside the safe zone (the middle 80% circle)
//   static/apple-touch-icon.png        the full square at 180 px: iOS rounds the corners itself
//
// The tile is the page's background in small: a gradient, blurred colour patches (solid shapes under a Gaussian blur,
// as the patches drifting behind the page), the darker bottom and a film grain (coarser than the page's, to show at
// this size), with the panels' gold edge on the rounded tile. The emblem has a soft shadow. Everything that belongs to
// this site is in APP below.
//
//   npm run icons     (by hand when the design changes: the PNGs are committed, the build doesn't draw them)

import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = 512; // drawing units; every output is scaled from this square

const APP = {
  // the favicon's disc (static/favicon.svg), in a 100-unit box: the hole lets the tile through
  emblem: `
  <path fill="#d6a432" fill-rule="evenodd" d="M 2 50 a 48 48 0 1 0 96 0 a 48 48 0 1 0 -96 0 Z M 38.5 50 a 11.5 11.5 0 1 0 23 0 a 11.5 11.5 0 1 0 -23 0 Z"/>
  <path fill="#f8c232" fill-rule="evenodd" d="M 4.5 50 a 45.5 45.5 0 1 0 91 0 a 45.5 45.5 0 1 0 -91 0 Z M 38.5 50 a 11.5 11.5 0 1 0 23 0 a 11.5 11.5 0 1 0 -23 0 Z"/>
  <path fill="#fde9a9" d="M 6.49 36.70 A 45.5 45.5 0 0 1 36.70 6.49 L 44.74 32.79 A 18 18 0 0 0 32.79 44.74 Z M 93.51 63.30 A 45.5 45.5 0 0 1 63.30 93.51 L 55.26 67.21 A 18 18 0 0 0 67.21 55.26 Z"/>
  <path fill="#ffa000" fill-rule="evenodd" d="M 31 50 a 19 19 0 1 0 38 0 a 19 19 0 1 0 -38 0 Z M 38.5 50 a 11.5 11.5 0 1 0 23 0 a 11.5 11.5 0 1 0 -23 0 Z"/>
  <path fill="#d98a0c" fill-rule="evenodd" d="M 36 50 a 14 14 0 1 0 28 0 a 14 14 0 1 0 -28 0 Z M 38.5 50 a 11.5 11.5 0 1 0 23 0 a 11.5 11.5 0 1 0 -23 0 Z"/>`,
  // blue, as the page: its navy, with a touch of the plum it drifts to
  base: ['#0b1230', '#122059', '#0a0f24'], // top left → bottom right
  patches: [
    // [cx, cy, rx, ry, colour, opacity]: ellipses in the 512 square, blurred together
    [70, 50, 223, 180, '#3a4fa3', 0.94],
    [500, 120, 186, 150, '#2b5fd9', 0.38],
    [470, 510, 198, 160, '#3a1a6a', 0.69],
    [40, 520, 186, 150, '#142a66', 0.88]
  ],
  edge: '#eab62f',
  grain: 0.09
};

/**
 * One icon as SVG. `shape`: 'tile' (rounded, with the gold edge) or 'square' (full bleed). `scale`: the emblem's
 * width, as a share of the icon.
 */
function icon({ shape, scale }) {
  const tile = shape === 'tile';
  const r = tile ? 112 : 0;
  const w = S * scale;
  const at = (S - w) / 2;
  const patches = APP.patches.map(
    ([cx, cy, rx, ry, colour, alpha]) =>
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${colour}" fill-opacity="${alpha}"/>`
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <clipPath id="shape"><rect width="${S}" height="${S}" rx="${r}"/></clipPath>
    <linearGradient id="base" x1="0" y1="0" x2="1" y2="1">
      ${APP.base.map((c, i, all) => `<stop offset="${i / (all.length - 1)}" stop-color="${c}"/>`).join('')}
    </linearGradient>
    <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/>
    </linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${APP.edge}" stop-opacity="1"/>
      <stop offset="0.4" stop-color="${APP.edge}" stop-opacity="0"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0.12"/>
    </linearGradient>
    <!-- grey noise, about two units a grain: still a texture once scaled down to 192 px -->
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="2" seed="7" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer>
        <feFuncR type="linear" slope="2.4" intercept="-0.7"/><feFuncG type="linear" slope="2.4" intercept="-0.7"/>
        <feFuncB type="linear" slope="2.4" intercept="-0.7"/>
      </feComponentTransfer>
    </filter>
    <!-- the patches melt into each other, as on the page (wider than the tile, so its edges stay coloured) -->
    <filter id="blur" filterUnits="userSpaceOnUse" x="${-S}" y="${-S}" width="${3 * S}" height="${3 * S}">
      <feGaussianBlur stdDeviation="${S * 0.11}"/>
    </filter>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="${S * 0.022}" stdDeviation="${S * 0.03}" flood-color="#000" flood-opacity="0.45"/>
    </filter>
  </defs>
  <g clip-path="url(#shape)">
    <rect width="${S}" height="${S}" fill="url(#base)"/>
    <g filter="url(#blur)">${patches.join('')}</g>
    <rect width="${S}" height="${S}" fill="url(#dark)"/>
    <rect width="${S}" height="${S}" filter="url(#grain)" opacity="${APP.grain}"/>
    <g filter="url(#shadow)" transform="translate(${at} ${at}) scale(${w / 100})">${APP.emblem}</g>
  </g>
  ${tile ? `<rect x="2.5" y="2.5" width="${S - 5}" height="${S - 5}" rx="${r - 2.5}" fill="none" stroke="url(#edge)" stroke-width="5"/>` : ''}
</svg>`;
}

function write(svg, size, file) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  const out = path.join(root, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, png);
  console.log('[icons]', file, `${(png.length / 1024).toFixed(0)} KB`);
}

// the tile fills its square (Chrome draws installed apps' icons as they are); the maskable emblem stays in the middle
// 80% circle Android keeps; iOS shows the square under a rounded mask, a little larger than Android's
for (const size of [192, 512]) {
  write(icon({ shape: 'tile', scale: 0.73 }), size, `static/icons/icon-${size}.png`);
  write(icon({ shape: 'square', scale: 0.62 }), size, `static/icons/maskable-${size}.png`);
}
write(icon({ shape: 'square', scale: 0.73 }), 180, 'static/apple-touch-icon.png');

// The manifests point at the icons with ?v=<hash of the file>: a new icon changes the manifest, which is what Chrome
// watches to update an installed app (it checks when the app is opened, about once a day)
const version = (file) =>
  crypto
    .createHash('sha1')
    .update(fs.readFileSync(path.join(root, 'static', file)))
    .digest('hex')
    .slice(0, 8);
for (const name of fs
  .readdirSync(path.join(root, 'static'))
  .filter((f) => f.endsWith('.webmanifest'))) {
  const file = path.join(root, 'static', name);
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const i of manifest.icons) {
    const src = i.src.split('?')[0];
    i.src = `${src}?v=${version(src)}`;
  }
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log('[icons]', `static/${name}: icon URLs versioned`);
}
