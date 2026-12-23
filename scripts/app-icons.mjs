// The icons: what a phone or computer shows for a screen added to its home
// screen, and in the browser tab. The same grains everywhere, the console's on
// a dark ground. Generated, and the results committed (public/icons/):
// `npm run icons` after changing the table below.
//
//   <key>-96.png   favicon (rounded corners)
//   <key>-180.png  apple-touch-icon
//   <key>-192.png, <key>-512.png, <key>.webmanifest  to install it
//
// Phones and browsers keep an icon long after it changed: so every link to
// one carries a piece of its hash (?v=), written into the pages here too.
//
// The square ones are full-bleed (phones round them themselves), the glyph
// inside the maskable safe zone (the middle 80% circle).
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { GRAIN, STEPS } from '../src/shared/mark.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'public/icons')

// colors: the background's gradient, top to bottom.
export const ICONS = [
  { key: 'brew', colors: ['#f59e0b', '#b45309'], name: 'gruitlog', start: '/' },
  { key: 'admin', colors: ['#78716c', '#292524'], name: 'gruitlog console', start: '/console' },
]

const SIZE = 512

function background([top, bottom], radius = 0) {
  return `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>`
    + `<rect width="${SIZE}" height="${SIZE}" rx="${radius}" fill="url(#bg)"/>`
}

const placed = (inner, size, attrs) => `<g transform="translate(${(SIZE - size) / 2} ${(SIZE - size) / 2}) scale(${size / 24})" ${attrs}>${inner}</g>`

const mark = () => placed(STEPS.map((step) => `<path transform="${step}" d="${GRAIN}"/>`).join(''), 380, 'fill="#fff" fill-rule="evenodd"')

async function render(icon, radius, size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${background(icon.colors, radius)}${mark()}</svg>`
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

// Every page and file that links to an icon.
export const LINKING = ['brew.html', 'admin.html', 'login-prompt.html', 'public/push-sw.js', ...ICONS.map((i) => `public/icons/${i.key}.webmanifest`)]
export const LINK = /(\/icons\/[\w-]+\.(?:png|webmanifest))(?:\?v=\w+)?/g
export const version = async (file) => createHash('sha256').update(await readFile(path.join(root, 'public', file))).digest('hex').slice(0, 8)

// The manifests first: the pages link to them by their own hash.
async function linkByHash() {
  for (const file of [...LINKING].reverse()) {
    const text = await readFile(path.join(root, file), 'utf8')
    const links = [...new Set([...text.matchAll(LINK)].map((m) => m[1]))]
    const versions = new Map(await Promise.all(links.map(async (link) => [link, await version(link)])))
    await writeFile(path.join(root, file), text.replace(LINK, (_, link) => `${link}?v=${versions.get(link)}`))
  }
}

async function main() {
  await mkdir(out, { recursive: true })
  for (const icon of ICONS) {
    await writeFile(path.join(out, `${icon.key}-96.png`), await render(icon, SIZE * 0.22, 96))
    for (const size of [180, 192, 512]) await writeFile(path.join(out, `${icon.key}-${size}.png`), await render(icon, 0, size))
    await writeFile(path.join(out, `${icon.key}.webmanifest`), JSON.stringify(manifest(icon), null, 2) + '\n')
  }
  await linkByHash()
  console.log(`${ICONS.length} icon sets in ${path.relative(root, out)}/`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
