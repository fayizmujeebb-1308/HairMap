/**
 * Regenerate the PWA and Android launcher icons from the approved brand mark.
 * Run with: node scripts/generate-icons.mjs
 */
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'android', 'hairmap_icon_v2.png')
const require = createRequire(import.meta.url)
const sharp = require('sharp')
const green = { r: 29, g: 158, b: 117 }

async function generatePwaIcons() {
  const output = path.join(root, 'public', 'icons')
  await fs.mkdir(output, { recursive: true })
  for (const size of [152, 180, 192, 512]) {
    await sharp(source).resize(size, size).png().toFile(path.join(output, `icon-${size}x${size}.png`))
  }
}

async function generateAndroidIcons() {
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const foreground = Buffer.alloc(info.width * info.height * 4)
  for (let i = 0; i < data.length; i += 4) {
    const whiteness = Math.min(data[i], data[i + 1], data[i + 2])
    const alpha = Math.max(0, Math.min(255, Math.round((whiteness - 110) * 255 / 145)))
    foreground[i] = foreground[i + 1] = foreground[i + 2] = 255
    foreground[i + 3] = alpha
  }

  const res = path.join(root, 'android', 'app', 'src', 'main', 'res')
  const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }
  for (const [density, size] of Object.entries(densities)) {
    const dir = path.join(res, `mipmap-${density}`)
    const fg = await sharp(foreground, { raw: { width: info.width, height: info.height, channels: 4 } })
      .resize(size, size).png().toBuffer()
    const launcher = await sharp({ create: { width: size, height: size, channels: 3, background: green } })
      .composite([{ input: fg }]).png().toBuffer()
    await Promise.all([
      fs.writeFile(path.join(dir, 'ic_launcher_foreground.png'), fg),
      fs.writeFile(path.join(dir, 'ic_launcher.png'), launcher),
      fs.writeFile(path.join(dir, 'ic_launcher_round.png'), launcher),
    ])
  }
}

await generatePwaIcons()
await generateAndroidIcons()
console.log('PWA and Android launcher icons generated.')
