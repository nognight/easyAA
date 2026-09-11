#!/usr/bin/env node
/**
 * Renders the PNG app-icon set from the SVG sources in `public/`.
 *
 * Browsers do not agree on SVG support for install icons, so the manifest and
 * the `apple-touch-icon` link need raster copies. The raster sizes are the ones
 * the major platforms actually request:
 *
 *   icon-192.png            Android / Chrome install prompt (192x192)
 *   icon-512.png            PWA splash & store listing (512x512)
 *   apple-touch-icon.png    iOS home screen (180x180, no transparency)
 *   icon-maskable-512.png   Android adaptive icon, full-bleed source
 *
 * Re-run after editing `public/favicon.svg` or `public/icon-maskable.svg`:
 *
 *   npm run generate:icons
 *
 * Chromium is required (Playwright's `npm run test:e2e:install` provides it).
 * The script is deliberately not part of `npm run build`: the PNGs are
 * committed, so a normal build never needs a browser.
 */
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')

/** source SVG -> [[output file, pixel size], ...] */
const targets = [
  [
    'favicon.svg',
    [
      ['icon-192.png', 192],
      ['icon-512.png', 512],
      ['apple-touch-icon.png', 180],
    ],
  ],
  ['icon-maskable.svg', [['icon-maskable-512.png', 512]]],
]

await mkdir(publicDir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage()

for (const [source, outputs] of targets) {
  const svg = await readFile(path.join(publicDir, source), 'utf8')
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

  for (const [file, size] of outputs) {
    // `omitBackground: false` keeps the icon opaque — iOS rounds the corners
    // itself and renders transparent pixels black.
    await page.setViewportSize({ width: size, height: size })
    await page.setContent(
      `<!doctype html><style>
         html,body{margin:0;padding:0;background:transparent}
         img{display:block;width:${size}px;height:${size}px}
       </style><img src="${dataUrl}" alt="">`,
    )
    await page.locator('img').waitFor()
    await page.screenshot({
      path: path.join(publicDir, file),
      omitBackground: true,
    })
    console.log(`✓ public/${file} (${size}×${size})`)
  }
}

await browser.close()
