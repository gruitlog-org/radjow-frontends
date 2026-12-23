// The screens' icons: what a phone or computer shows for a screen added to
// its home screen, and in the browser tab. Generated, and the results
// committed (public/icons/): `npm run icons` after changing the table below.
//
//   <key>-96.png   favicon (rounded corners)
//   <key>-180.png  apple-touch-icon
//   <key>-192.png, <key>-512.png, <key>.webmanifest  to install it
//
// The square ones are full-bleed (phones round them themselves), the glyph
// inside the maskable safe zone (the middle 80% circle).
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { GRAIN, STEPS } from '../src/shared/mark.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'public/icons')

// glyph: a lucide icon, or 'mark', gruitlog's own; colors: the background's gradient, top to bottom.
export const ICONS = [
  { key: 'brew', glyph: 'mark', colors: ['#f59e0b', '#b45309'], name: 'gruitlog', start: '/' },
  { key: 'admin', glyph: 'layout-dashboard', colors: ['#78716c', '#292524'], name: 'gruitlog console', start: '/console' },
]

const SIZE = 512

function background([top, bottom], radius = 0) {
  return `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>`
    + `<rect width="${SIZE}" height="${SIZE}" rx="${radius}" fill="url(#bg)"/>`
}

const placed = (inner, size, attrs) => `<g transform="translate(${(SIZE - size) / 2} ${(SIZE - size) / 2}) scale(${size / 24})" ${attrs}>${inner}</g>`

const mark = () => placed(STEPS.map((step) => `<path transform="${step}" d="${GRAIN}"/>`).join(''), 300, 'fill="#fff" fill-rule="evenodd"')

async function lucideGlyph(name) {
  const file = path.join(root, `node_modules/lucide-react/dist/esm/icons/${name}.mjs`)
  const { __iconData } = await import(pathToFileURL(file).href)
  const attr = (attrs) => Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')
  const glyph = 280
  return `<g transform="translate(${(SIZE - glyph) / 2} ${(SIZE - glyph) / 2}) scale(${glyph / 24})" fill="none" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">`
    + __iconData.node.map(([tag, attrs]) => `<${tag} ${attr(attrs)}/>`).join('')
    + '</g>'
}

async function render(icon, radius, size) {
  const glyph = icon.glyph === 'mark' ? mark() : await lucideGlyph(icon.glyph)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${background(icon.colors, radius)}${glyph}</svg>`
  return sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toBuffer()
}

function manifest(icon) {
  return {
    name: icon.name,
    short_name: icon.name,
    start_url: icon.start,
    id: icon.start,
    scope: '/',
    display: 'standalone',
    background_color: icon.colors[1],
    icons: [
      { src: `/icons/${icon.key}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/icons/${icon.key}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/icons/${icon.key}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}

async function main() {
  await mkdir(out, { recursive: true })
  for (const icon of ICONS) {
    await writeFile(path.join(out, `${icon.key}-96.png`), await render(icon, SIZE * 0.22, 96))
    for (const size of [180, 192, 512]) await writeFile(path.join(out, `${icon.key}-${size}.png`), await render(icon, 0, size))
    await writeFile(path.join(out, `${icon.key}.webmanifest`), JSON.stringify(manifest(icon), null, 2) + '\n')
  }
  console.log(`${ICONS.length} icon sets in ${path.relative(root, out)}/`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
