/** Generate the Play feature graphic and copy the approved 512px app icon. */
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const sharp = require('sharp')
const output = path.join(root, 'play-store-assets')
const iconPath = path.join(root, 'android', 'hairmap_icon_v2.png')
await fs.mkdir(output, { recursive: true })

const icon = await fs.readFile(iconPath)
await sharp(icon).resize(512, 512).png().toFile(path.join(output, 'app-icon-512.png'))
const iconData = icon.toString('base64')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500">
<rect width="1024" height="500" fill="#F7F8F3"/>
<image href="data:image/png;base64,${iconData}" x="64" y="54" width="64" height="64"/>
<text x="146" y="97" font-family="Arial,sans-serif" font-size="29" fill="#213B2D">HairMap</text>
<text x="64" y="222" font-family="Georgia,serif" font-size="52" fill="#213B2D">Your routine.</text>
<text x="64" y="285" font-family="Georgia,serif" font-size="52" fill="#213B2D">Your progress.</text>
<text x="66" y="348" font-family="Arial,sans-serif" font-size="20" fill="#526057">A clearer record, over time.</text>
<path d="M620 96V405" stroke="#D2D8CD"/>
<g font-family="Arial,sans-serif"><g fill="#53694D" font-size="14"><text x="674" y="164">01</text><text x="674" y="264">02</text><text x="674" y="364">03</text></g>
<g fill="#213B2D" font-size="24"><text x="718" y="164">Progress photos</text><text x="718" y="264">Treatment routines</text><text x="718" y="364">Your history</text></g></g>
<path d="M674 200H960M674 300H960" stroke="#D2D8CD"/>
</svg>`

await sharp(Buffer.from(svg))
  .flatten({ background: '#f4faf7' })
  .png()
  .toFile(path.join(output, 'feature-graphic-1024x500.png'))

console.log(`Play assets written to ${output}`)
